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

export const paymentRouter = express.Router();

// public - the home page shows pricing to logged out visitors
paymentRouter.get("/plans", asyncHandler(viewPlans));

// everything below is open to every logged in user - unpaid and expired users need these to buy or renew
paymentRouter.use(isAuthorized);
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
