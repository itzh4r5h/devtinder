import { rateLimit } from "express-rate-limit";

const MINUTE = 60 * 1000;

// same error shape as the error middleware; express-rate-limit also sets Retry-After
const handler = (req, res, next, options) => {
  const waitSecs = Math.ceil(options.windowMs / 1000);
  res.status(options.statusCode).json({
    success: false,
    message: `too many requests, please try again in ${Math.ceil(waitSecs / 60)} minutes`,
  });
};

// in memory store, so the counts are per server process (single server only, like the cleanup job)
const limiter = (windowMs, limit, extra = {}) =>
  rateLimit({ windowMs, limit, standardHeaders: "draft-7", legacyHeaders: false, handler, ...extra });

// logged out auth routes (signin, signup, verification, forgot/reset password), per ip.
// stops one client from hammering many accounts; the per account lockout handles a single account
export const authLimiter = limiter(15 * MINUTE, 20);

// logged in account settings (change password/email, delete account), per user.
// use after isAuthorized
export const accountLimiter = limiter(15 * MINUTE, 20, {
  keyGenerator: (req) => req.user._id.toString(),
});
