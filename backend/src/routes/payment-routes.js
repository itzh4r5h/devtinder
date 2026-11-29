import express from "express";
import { isAuthorized, isValidData } from "../middlewares/auth-middleware.js";
import { asyncHandler } from "../middlewares/async-handler.js";
import {
  cancelPaymentOrder,
  createPaymentOrder,
  handleWebhook,
  verifyPayment,
  viewOrderStatus,
  viewPaymentHistory,
  viewPlans,
} from "../controllers/payment-controller.js";

// the webhook needs the raw body for its signature, so app.js mounts this before express.json
export const paymentWebhookHandler = [
  express.raw({ type: "application/json", limit: "1mb" }),
  asyncHandler(handleWebhook),
];

// open to every logged in user - unpaid and expired users need these to buy or renew
export const paymentRouter = express.Router();

paymentRouter.use(isAuthorized);

// for showing the pricing cards
paymentRouter.get("/plans", asyncHandler(viewPlans));
// for creating a razorpay order before opening checkout
paymentRouter.post("/order", isValidData, asyncHandler(createPaymentOrder));
// for deleting an order when checkout is closed without paying
paymentRouter.delete("/order/:orderId", asyncHandler(cancelPaymentOrder));
// for verifying the checkout response and activating premium right away
paymentRouter.post("/verify", isValidData, asyncHandler(verifyPayment));
// for polling an order's status after checkout (settled by the webhook)
paymentRouter.get("/order/:orderId", asyncHandler(viewOrderStatus));
// for viewing past payments
paymentRouter.get("/history", asyncHandler(viewPaymentHistory));
