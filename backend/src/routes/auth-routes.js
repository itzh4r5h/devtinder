import express from "express";
import { asyncHandler } from "../middlewares/async-handler.js";
import {
  cancelEmailChange,
  changePassword,
  requestEmailChange,
  resendEmailChangeOtp,
  resendVerificationEmail,
  resetPassword,
  sendForgotPasswordOtp,
  signin,
  signout,
  signup,
  verifyEmail,
  verifyEmailChange,
} from "../controllers/auth-controller.js";
import { isAuthorized, isValidData } from "../middlewares/auth-middleware.js";
import { accountLimiter, authLimiter } from "../middlewares/rate-limit.js";

export const authRouter = express.Router();

authRouter.post("/signup", authLimiter, isValidData, asyncHandler(signup));
authRouter.post("/signin", authLimiter, isValidData, asyncHandler(signin));
authRouter.post("/signout", isAuthorized, asyncHandler(signout));
authRouter.post("/verify-email", authLimiter, isValidData, asyncHandler(verifyEmail));
authRouter.post("/resend-verification", authLimiter, isValidData, asyncHandler(resendVerificationEmail));
authRouter.post("/forgot-password", authLimiter, isValidData, asyncHandler(sendForgotPasswordOtp));
authRouter.post("/reset-password", authLimiter, isValidData, asyncHandler(resetPassword));

// ---------- account settings (logged in) ----------
authRouter.patch("/change-password", isAuthorized, accountLimiter, isValidData, asyncHandler(changePassword));
// sends an otp to the new address, the email only changes after /change-email/verify
authRouter.post("/change-email", isAuthorized, accountLimiter, isValidData, asyncHandler(requestEmailChange));
authRouter.post("/change-email/resend", isAuthorized, accountLimiter, asyncHandler(resendEmailChangeOtp));
authRouter.post("/change-email/verify", isAuthorized, accountLimiter, isValidData, asyncHandler(verifyEmailChange));
authRouter.delete("/change-email", isAuthorized, accountLimiter, asyncHandler(cancelEmailChange));
