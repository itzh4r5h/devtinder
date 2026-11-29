import { CustomError } from "./error-middleware.js";

export const isPremium = (user) =>
  Boolean(user.premiumExpiresAt) && user.premiumExpiresAt.getTime() > Date.now();

// 402 with a code, so the frontend knows whether to show the pricing or the renew page
export const premiumError = (user) =>
  user.premiumExpiresAt
    ? new CustomError("your premium has expired, please renew to continue", 402, "PREMIUM_EXPIRED")
    : new CustomError("buy premium to start using devtinder", 402, "PREMIUM_REQUIRED");

// use after isAuthorized
export const requirePremium = async (req, res, next) => {
  if (!isPremium(req.user)) {
    throw premiumError(req.user);
  }
  next();
};
