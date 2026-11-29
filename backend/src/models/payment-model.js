import mongoose from "mongoose";

const { Schema } = mongoose;

// one document per razorpay order; kept even after the user is deleted (accounting)
const paymentSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "user is required"],
    },
    // snapshot, so the record still says who paid after the account is gone
    email: {
      type: String,
      required: [true, "email is required"],
    },
    plan: {
      type: String,
      required: [true, "plan is required"],
      enum: {
        values: ["monthly", "yearly"],
        message: "plan must be monthly or yearly",
      },
    },
    // in paise
    amount: {
      type: Number,
      required: [true, "amount is required"],
    },
    currency: {
      type: String,
      default: "INR",
    },
    razorpayOrderId: {
      type: String,
      required: [true, "razorpay order id is required"],
    },
    razorpayPaymentId: {
      type: String,
    },
    status: {
      type: String,
      enum: {
        values: ["created", "paid", "failed"],
        message: "invalid payment status",
      },
      default: "created",
    },
    failureReason: {
      type: String,
      default: null,
    },
    // the premium period this payment bought
    periodStart: Date,
    periodEnd: Date,
    paidAt: Date,
  },
  { timestamps: true },
);

paymentSchema.index({ razorpayOrderId: 1 }, { unique: true });
paymentSchema.index({ razorpayPaymentId: 1 }, { unique: true, sparse: true });
paymentSchema.index({ user: 1, createdAt: -1 });

export const Payment = mongoose.model("Payment", paymentSchema);
