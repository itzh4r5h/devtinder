import { CustomError } from "../middlewares/error-middleware.js";
import { Payment } from "../models/payment-model.js";
import {
  activatePremium,
  cancelOrder,
  createOrder,
  getOrderStatus,
  getPaymentHistory,
  isValidCheckoutSignature,
  isValidWebhookSignature,
  listPlans,
  markPaymentFailed,
} from "../services/payment-service.js";
import {
  createOrderValidator,
  orderIdValidator,
  verifyPaymentValidator,
} from "../joi-validators/payment-validators.js";
import { User } from "../models/user-model.js";

const premiumStatus = (user) => ({
  premiumPlan: user?.premiumPlan ?? null,
  premiumExpiresAt: user?.premiumExpiresAt ?? null,
});

// ==================================== PLANS ====================================
export const viewPlans = async (req, res) => {
  res.status(200).json({
    success: true,
    plans: listPlans(),
  });
};

// ==================================== CREATE ORDER ====================================
export const createPaymentOrder = async (req, res) => {
  const { error, value } = createOrderValidator({ plan: req.body.plan });

  if (error) {
    throw new CustomError(error, 400);
  }

  const order = await createOrder(req.user, value.plan);

  res.status(201).json({
    success: true,
    order,
  });
};

// ==================================== CANCEL ORDER (checkout closed without paying) ====================================
export const cancelPaymentOrder = async (req, res) => {
  const { error, value } = orderIdValidator({ orderId: req.params.orderId });

  if (error) {
    throw new CustomError(error, 400);
  }

  const result = await cancelOrder(req.user._id, value.orderId);
  if (!result) {
    throw new CustomError("order not found", 404);
  }

  res.status(200).json({
    success: true,
    deleted: result === "deleted",
    message: result === "deleted" ? "order cancelled" : "order has a payment attempt, keeping it",
  });
};

// ==================================== VERIFY (after checkout) ====================================
// the instant path - the webhook does the same thing in case this call never arrives
export const verifyPayment = async (req, res) => {
  const { error, value } = verifyPaymentValidator({
    razorpay_order_id: req.body.razorpay_order_id,
    razorpay_payment_id: req.body.razorpay_payment_id,
    razorpay_signature: req.body.razorpay_signature,
  });

  if (error) {
    throw new CustomError(error, 400);
  }

  const { razorpay_order_id: orderId, razorpay_payment_id: paymentId } = value;

  const isOwnOrder = await Payment.exists({ razorpayOrderId: orderId, user: req.user._id });
  if (!isOwnOrder) {
    throw new CustomError("order not found", 404);
  }

  if (!isValidCheckoutSignature(orderId, paymentId, value.razorpay_signature)) {
    throw new CustomError("payment verification failed", 400);
  }

  await activatePremium(orderId, paymentId);
  const user = await User.findById(req.user._id).select("premiumPlan premiumExpiresAt").lean();

  res.status(200).json({
    success: true,
    message: "payment successful, welcome to premium!",
    ...premiumStatus(user),
  });
};

// ==================================== ORDER STATUS (polled after checkout) ====================================
export const viewOrderStatus = async (req, res) => {
  const { error, value } = orderIdValidator({ orderId: req.params.orderId });

  if (error) {
    throw new CustomError(error, 400);
  }

  const order = await getOrderStatus(req.user._id, value.orderId);
  if (!order) {
    throw new CustomError("order not found", 404);
  }

  res.status(200).json({
    success: true,
    order,
    ...premiumStatus(req.user),
  });
};

// ==================================== HISTORY ====================================
export const viewPaymentHistory = async (req, res) => {
  const payments = await getPaymentHistory(req.user._id);

  res.status(200).json({
    success: true,
    payments,
  });
};

// ==================================== RAZORPAY WEBHOOK ====================================
// mounted with express.raw - the signature is over the exact bytes razorpay sent
export const handleWebhook = async (req, res) => {
  const signature = req.get("x-razorpay-signature");

  if (!Buffer.isBuffer(req.body) || !isValidWebhookSignature(req.body, signature)) {
    throw new CustomError("invalid webhook signature", 400);
  }

  let event;
  try {
    event = JSON.parse(req.body.toString("utf8"));
  } catch {
    throw new CustomError("invalid webhook payload", 400);
  }

  const payment = event.payload?.payment?.entity;
  const orderId = payment?.order_id ?? event.payload?.order?.entity?.id;

  // orders created outside this app (no matching Payment) are simply ignored by the service
  if (orderId) {
    switch (event.event) {
      case "payment.captured":
      case "order.paid":
        if (payment?.id) await activatePremium(orderId, payment.id);
        break;
      case "payment.failed":
        await markPaymentFailed(orderId, payment?.error_description);
        break;
      default:
        break;
    }
  }

  // always 200 for a valid signature so razorpay doesn't keep retrying
  res.status(200).json({ success: true });
};
