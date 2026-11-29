import express from "express";
import { asyncHandler } from "../middlewares/async-handler.js";
import { updateProfile, updateProfilePic, viewProfile } from "../controllers/user-controller.js";
import { isAuthorized, isValidData } from "../middlewares/auth-middleware.js";
import { upload } from "../utils/uploadImage.js";
import { requirePremium } from "../middlewares/require-premium.js";

export const userRouter = express.Router();

userRouter.get("/me", isAuthorized, asyncHandler(viewProfile));
// editing the profile needs premium, /me stays open so the frontend can read the plan status
userRouter.patch('/edit', isAuthorized, requirePremium, isValidData, asyncHandler(updateProfile))
userRouter.patch('/pic', isAuthorized, requirePremium, upload.single('pic'), asyncHandler(updateProfilePic))
