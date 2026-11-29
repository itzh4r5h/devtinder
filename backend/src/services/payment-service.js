import crypto from "node:crypto";
import Razorpay from "razorpay";
import { Payment } from "../models/payment-model.js";
import { User } from "../models/user-model.js";
import { CURRENCY, EXPIRED_GRACE_MONTHS, PLANS } from "../config/plans.js";

const REQUIRED_ENV = ["RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "RAZORPAY_WEBHOOK_SECRET"];

let razorpay = null;

// call once on startup - payments can't work without all three keys
export const assertPaymentConfig = () => {
  const missing = REQUIRED_ENV.filter((key) => !process.env[key]);
  if (missing.length) {
    throw new Error(`${missing.join(", ")} must be set in .env`);
  }
  razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
};

const getRazorpay = () => {
  if (!razorpay) assertPaymentConfig();
  return razorpay;
};

// ==================================== SIGNATURES ====================================
const hmacHex = (secret, data) => crypto.createHmac("sha256", secret).update(data).digest("hex");

// constant time compare, false for missing or different length signatures
const safeEqual = (expected, received) => {
  if (typeof received !== "string") return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(received);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

// signature razorpay checkout returns to the browser after a successful payment
export const isValidCheckoutSignature = (orderId, paymentId, signature) =>
  safeEqual(hmacHex(process.env.RAZORPAY_KEY_SECRET, `${orderId}|${paymentId}`), signature);

// X-Razorpay-Signature header, computed over the raw request body
export const isValidWebhookSignature = (rawBody, signature) =>
  safeEqual(hmacHex(process.env.RAZORPAY_WEBHOOK_SECRET, rawBody), signature);

// ==================================== PLANS ====================================
export const listPlans = () =>
  Object.values(PLANS).map(({ id, name, months, amount, originalAmount, discountPercent }) => ({
    id,
    name,
    months,
    amount,
    originalAmount,
    discountPercent,
    currency: CURRENCY,
  }));

// ==================================== CREATE ORDER ====================================
export const createOrder = async (user, planId) => {
  const plan = PLANS[planId];

  const order = await getRazorpay().orders.create({
    amount: plan.amount,
    currency: CURRENCY,
    // razorpay allows max 40 characters
    receipt: `rcpt_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`,
    notes: { userId: user._id.toString(), plan: plan.id },
  });

  await Payment.create({
    user: user._id,
    email: user.email,
    plan: plan.id,
    amount: plan.amount,
    currency: CURRENCY,
    razorpayOrderId: order.id,
  });

  return {
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
    keyId: process.env.RAZORPAY_KEY_ID,
    plan: plan.id,
    prefill: { name: user.name, email: user.email },
  };
};

// ==================================== ACTIVATE PREMIUM ====================================
// called by both /verify and the webhook - whichever comes first activates, the other is a no-op
// returns the payment, or null for an order this app doesn't know
export const activatePremium = async (orderId, paymentId) => {
  // atomic: only one caller can move the order to paid, so the period is never added twice
  // a failed attempt can still be followed by a successful retry on the same order
  const payment = await Payment.findOneAndUpdate(
    { razorpayOrderId: orderId, status: { $ne: "paid" } },
    {
      $set: {
        status: "paid",
        razorpayPaymentId: paymentId,
        paidAt: new Date(),
        failureReason: null,
      },
    },
    { returnDocument: "after" },
  );

  if (!payment) {
    return Payment.findOne({ razorpayOrderId: orderId });
  }

  const plan = PLANS[payment.plan];

  // one atomic pipeline update so two payments landing together can't lose days:
  // the new period starts at the current expiry if it's still in the future (early renew), else now
  const user = await User.findOneAndUpdate(
    { _id: payment.user },
    [
      {
        $set: {
          premiumPeriodStart: { $max: [{ $ifNull: ["$premiumExpiresAt", "$$NOW"] }, "$$NOW"] },
        },
      },
      {
        $set: {
          premiumPlan: plan.id,
          premiumExpiresAt: {
            $dateAdd: { startDate: "$premiumPeriodStart", unit: "month", amount: plan.months },
          },
          lastDeletionReminderAt: null,
        },
      },
      {
        $set: {
          scheduledDeletionAt: {
            $dateAdd: { startDate: "$premiumExpiresAt", unit: "month", amount: EXPIRED_GRACE_MONTHS },
          },
        },
      },
    ],
    { returnDocument: "after", updatePipeline: true },
  ).select("premiumPlan premiumExpiresAt premiumPeriodStart");

  if (!user) {
    // the account was deleted before the payment came through
    console.error(`payment ${paymentId} for order ${orderId} has no user`);
    return payment;
  }

  payment.periodStart = user.premiumPeriodStart;
  payment.periodEnd = user.premiumExpiresAt;
  await payment.save();

  return payment;
};

// ==================================== FAILED PAYMENT ====================================
// never overwrites an order that was already paid
export const markPaymentFailed = async (orderId, reason) => {
  await Payment.updateOne(
    { razorpayOrderId: orderId, status: { $ne: "paid" } },
    { $set: { status: "failed", failureReason: reason || "payment failed" } },
  );
};

// ==================================== CANCEL ABANDONED ORDER ====================================
// called when the user closes checkout without paying, so unused "created" orders don't pile up
// returns "deleted", "kept" (razorpay has seen a payment attempt) or null (no such open order)
export const cancelOrder = async (userId, orderId) => {
  const payment = await Payment.findOne({ razorpayOrderId: orderId, user: userId, status: "created" })
    .select("_id")
    .lean();
  if (!payment) return null;

  // the popup can be closed after paying (slow UPI, bank redirect) before checkout reports success;
  // deleting then would make the webhook ignore a real payment, so only delete untouched orders
  const order = await getRazorpay().orders.fetch(orderId);
  if (order.status !== "created") return "kept";

  // conditional, in case verify or the webhook moved it to paid in the meantime
  const { deletedCount } = await Payment.deleteOne({ _id: payment._id, status: "created" });
  return deletedCount ? "deleted" : "kept";
};

// ==================================== READS ====================================
export const getOrderStatus = (userId, orderId) =>
  Payment.findOne({ razorpayOrderId: orderId, user: userId })
    .select("razorpayOrderId plan amount currency status failureReason periodStart periodEnd paidAt")
    .lean();

// abandoned checkouts (still "created") are left out
export const getPaymentHistory = (userId) =>
  Payment.find({ user: userId, status: { $ne: "created" } })
    .sort({ createdAt: -1 })
    .select("razorpayOrderId plan amount currency status failureReason periodStart periodEnd paidAt createdAt")
    .lean();
