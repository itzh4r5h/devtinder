import { CustomError } from "../middlewares/error-middleware.js";
import { User } from "../models/user-model.js";
import {
  changeEmailValidator,
  changePasswordValidator,
  emailValidator,
  otpValidator,
  resetPasswordValidator,
  signinValidator,
  signupValidator,
  verifyEmailValidator,
} from "../joi-validators/auth-validators.js";
import { profileCompletion } from "../utils/profileCompletion.js";
import { sendEmail } from "../utils/sendEmail.js";
import { emailVerification } from "../email-templates/email-verification.js";
import { forgotPasswordOtp } from "../email-templates/forgot-password-otp.js";
import { emailChangeOtp } from "../email-templates/email-change-otp.js";
import { disconnectUser } from "../socket/index.js";
import { assertPassword } from "../services/account-service.js";
import { CLEAR_ALL_LOCKS, SIGNIN_LOCK, verifyPasswordWithLockout } from "../services/lockout-service.js";
import crypto from "crypto";
import { UNPAID_GRACE_DAYS } from "../config/plans.js";

const FIFTEEN_MINS = 15 * 60 * 1000;
const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;
// minimum gap between two verification emails for the same account
const RESEND_COOLDOWN = 60 * 1000;

// ---------- forgot password ----------
const OTP_LENGTH = 6;
// no 0/O or 1/I so the otp is easy to read from the email
const OTP_CHARSET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const OTP_EXPIRY_MINS = 10;
// wrong otp attempts allowed before a new otp has to be requested
const MAX_OTP_ATTEMPTS = 5;

// creates a random token for the email link and returns it with its sha256 hash
// only the hash is stored in db, the raw token goes in the email
const generateVerificationToken = () => {
  const token = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  return { token, tokenHash };
};

// creates a 6 character otp using crypto.randomInt (unbiased) and returns it with its sha256 hash
// only the hash is stored in db, the raw otp goes in the email
const generateResetOtp = () => {
  let otp = "";
  for (let i = 0; i < OTP_LENGTH; i++) {
    otp += OTP_CHARSET[crypto.randomInt(OTP_CHARSET.length)];
  }
  return { otp, otpHash: hashOtp(otp) };
};

// otp is case insensitive, so always hash the uppercase version
const hashOtp = (otp) => crypto.createHash("sha256").update(otp.trim().toUpperCase()).digest("hex");

// ---------- shared otp flow (forgot password + change email) ----------
// each flow keeps its otp in its own set of fields
const RESET_OTP = {
  hash: "resetPasswordOtpHash",
  expiration: "resetPasswordOtpExpiration",
  attempts: "resetPasswordOtpAttempts",
  lastSent: "lastResetOtpSent",
};
const EMAIL_CHANGE_OTP = {
  hash: "emailChangeOtpHash",
  expiration: "emailChangeOtpExpiration",
  attempts: "emailChangeOtpAttempts",
  lastSent: "lastEmailChangeOtpSent",
};

// these fields are select: false, so ask for them explicitly
const selectOtpFields = (fields) => Object.values(fields).map((field) => `+${field}`).join(" ");

// update for a freshly sent otp; a new otp also resets the wrong attempts counter
const newOtpUpdate = (fields, otpHash, now) => ({
  [fields.hash]: otpHash,
  [fields.expiration]: new Date(now + OTP_EXPIRY_MINS * 60 * 1000),
  [fields.attempts]: 0,
  [fields.lastSent]: new Date(now),
});

// sends the otp email, throws CustomError if resend fails.
// if it never went out, the otp is removed and the cooldown cleared, but only if
// no newer otp was sent since (lastSent still matches this send)
const sendOtpEmail = async ({ user, to, fields, sentAt, subject, htmlBody }) => {
  const error = await sendEmail({ from: "no-reply", to, subject, htmlBody });

  if (error) {
    await User.updateOne(
      { _id: user._id, [fields.lastSent]: sentAt },
      { $unset: { [fields.lastSent]: 1, [fields.hash]: 1, [fields.expiration]: 1 } },
    );
    throw new CustomError("failed to send otp, please try again", 500);
  }
};

// counts this attempt before checking the otp, in one query, so parallel requests
// can't get more than MAX_OTP_ATTEMPTS guesses. returns null if there is no otp
// or no attempts are left
const claimOtpAttempt = (filter, fields, extraSelect = "") =>
  User.findOneAndUpdate(
    {
      ...filter,
      [fields.hash]: { $exists: true },
      [fields.attempts]: { $lt: MAX_OTP_ATTEMPTS },
    },
    { $inc: { [fields.attempts]: 1 } },
    { returnDocument: "after" },
  ).select(`${selectOtpFields(fields)} ${extraSelect}`.trim());

// throws if the otp is expired or wrong, with the attempts left
const assertOtpValid = (user, fields, otp) => {
  const expiration = user[fields.expiration];
  if (!expiration || expiration.getTime() < Date.now()) {
    throw new CustomError("otp expired, please request a new one", 400);
  }

  // constant time compare so the response time doesn't leak how much of the otp matched
  const isOtpValid = crypto.timingSafeEqual(
    Buffer.from(hashOtp(otp), "hex"),
    Buffer.from(user[fields.hash], "hex"),
  );

  if (!isOtpValid) {
    const attemptsLeft = MAX_OTP_ATTEMPTS - user[fields.attempts];

    if (attemptsLeft <= 0) {
      throw new CustomError("too many wrong attempts, please request a new otp", 400);
    }

    throw new CustomError(`invalid otp, ${attemptsLeft} attempt${attemptsLeft === 1 ? "" : "s"} left`, 400);
  }
};

// sends the verification email, throws CustomError if resend fails
// lastSent is the date saved as lastVerificationSent for this send
const sendVerificationEmail = async (user, token, lastSent) => {
  const verificationUrl = `${process.env.FRONTEND_URL}/verify-email?token=${token}`;
  const resendUrl = `${process.env.FRONTEND_URL}/resend-verification`;

  const error = await sendEmail({
    from: "no-reply",
    to: user.email,
    subject: "Verify your DevTinder account",
    htmlBody: emailVerification({ name: user.name, verificationUrl, resendUrl }),
  });

  if (error) {
    // email never went out, so don't make the user wait for the cooldown.
    // only clear it if no newer send has happened since
    await User.updateOne(
      { _id: user._id, lastVerificationSent: lastSent },
      { $unset: { lastVerificationSent: 1 } },
    );
    throw new CustomError("failed to send verification email, please try again", 500);
  }
};

// mongo filter that matches users whose cooldown has passed (or who never got an email)
// field is the date field that stores when the last email was sent
const cooldownPassedFilter = (now, field = "lastVerificationSent") => ({
  $or: [
    { [field]: { $exists: false } },
    { [field]: { $lte: new Date(now - RESEND_COOLDOWN) } },
  ],
});

// throws a 429 with how long the user has to wait, also sets the Retry-After header
const throwCooldownError = (lastSent, now, res, thing = "link") => {
  const waitMs = (lastSent?.getTime() ?? now) + RESEND_COOLDOWN - now;
  const waitSecs = Math.max(1, Math.ceil(waitMs / 1000));
  res.set("Retry-After", String(waitSecs));
  throw new CustomError(`please wait ${waitSecs} seconds before requesting a new ${thing}`, 429);
};

const setTokenInCookie = (user, res) => {
  const token = user.generateJWT();

  const ONE_MIN = 60 * 1000;
  const ONE_HOUR = 60 * ONE_MIN;
  const ONE_DAY = 24 * ONE_HOUR;

  res.cookie("token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'prod' ? true : false,
    sameSite: 'lax',
    maxAge: ONE_DAY,
  });
};

const removePasswordFromUser = (user) => {
  const userData = user.toObject();
  delete userData.password;
  delete userData.verificationTokenHash;
  delete userData.resetPasswordOtpHash;

  return userData;
};

export const signup = async (req, res) => {
  const { name, email, password } = req.body;

  // will get either error message or undefined
  const errorMessage = signupValidator({ name, email, password });

  if (errorMessage) {
    throw new CustomError(errorMessage, 400);
  }

  let user = await User.findOne({ email });

  if (user?.isVerified) {
    throw new CustomError("account already exists", 409);
  }

  const { token, tokenHash } = generateVerificationToken();
  const now = Date.now();
  const verificationFields = {
    verificationTokenHash: tokenHash,
    tokenExpiration: new Date(now + FIFTEEN_MINS),
    lastVerificationSent: new Date(now),
  };

  if (user) {
    // rate limit: claim the send slot first, in one query, so repeated or parallel
    // signups can't send more than one email per cooldown (or change the password)
    const claimed = await User.findOneAndUpdate(
      { _id: user._id, isVerified: false, ...cooldownPassedFilter(now) },
      { lastVerificationSent: new Date(now) },
    );

    if (!claimed) {
      const latest = await User.findById(user._id);

      if (latest?.isVerified) {
        throw new CustomError("account already exists", 409);
      }

      throwCooldownError(latest?.lastVerificationSent, now, res);
    }

    // email exists but was never verified, so overwrite it with the new signup details
    user.set({
      name,
      password, // re-hashed by the pre save hook
      ...verificationFields,
      unverifiedExpiresAt: new Date(now + SEVEN_DAYS),
    });
    await user.save();
  } else {
    user = await User.create({ name, email, password, ...verificationFields });
  }

  await sendVerificationEmail(user, token, new Date(now));

  // no cookie here, the user gets logged in only after verifying the email
  res.status(201).json({
    success: true,
    message: 'verification link sent, check your email!',
    // seconds until another email can be requested, lets the frontend show a countdown
    retryAfter: RESEND_COOLDOWN / 1000,
  });
};

export const signin = async (req, res) => {
  const { email, password } = req.body;

  const errorMessage = signinValidator({ email, password });

  if (errorMessage) {
    throw new CustomError(errorMessage, 400);
  }

  // 5 wrong passwords in a row lock signin for 24 hours (a password reset unlocks it)
  const user = await verifyPasswordWithLockout({
    filter: { email: email.trim().toLowerCase() },
    password,
    lock: SIGNIN_LOCK,
    res,
    notFound: new CustomError("invalid credentials", 401),
    wrong: new CustomError("invalid credentials", 401),
  });

  // checked after the password so verification status isn't revealed without valid credentials
  if (!user.isVerified) {
    throw new CustomError("please verify your email first, check your inbox or request a new link", 403);
  }

  const userData = removePasswordFromUser(user);
  const { profileCompletionCount } = profileCompletion(userData)
  userData.profileCompletionCount = profileCompletionCount

  setTokenInCookie(user, res);
  res.status(200).json({
    success: true,
    message: 'signed in successfully',
    user: userData
  });
};

export const signout = async (req, res) => {
  res.clearCookie('token', { httpOnly: true })

  res.status(200).json({
    success: true,
    message: 'signed out successfully'
  })
}

export const verifyEmail = async (req, res) => {
  const { token } = req.body;

  const errorMessage = verifyEmailValidator({ token });

  if (errorMessage) {
    throw new CustomError(errorMessage, 400);
  }

  // only the hash is stored in db, so hash the token from the link to look the user up
  const tokenHash = crypto.createHash("sha256").update(token.trim()).digest("hex");

  const user = await User.findOne({ verificationTokenHash: tokenHash });

  if (!user) {
    throw new CustomError("invalid or already used verification link", 400);
  }

  if (!user.tokenExpiration || user.tokenExpiration.getTime() < Date.now()) {
    throw new CustomError("verification link expired, please request a new one", 400);
  }

  // mark as verified and clear the token fields, unsetting unverifiedExpiresAt
  // also keeps the user safe from the ttl index
  user.isVerified = true;
  user.verificationTokenHash = undefined;
  user.tokenExpiration = undefined;
  user.unverifiedExpiresAt = undefined;
  // now the user has UNPAID_GRACE_DAYS to buy premium, otherwise the cleanup job deletes the account
  user.scheduledDeletionAt = new Date(Date.now() + UNPAID_GRACE_DAYS * 24 * 60 * 60 * 1000);
  await user.save();

  const userData = removePasswordFromUser(user);
  const { profileCompletionCount } = profileCompletion(userData)
  userData.profileCompletionCount = profileCompletionCount

  // verifying the email logs the user in
  setTokenInCookie(user, res);
  res.status(200).json({
    success: true,
    message: "email verified successfully",
    user: userData
  });
};

export const resendVerificationEmail = async (req, res) => {
  const { email } = req.body;

  const errorMessage = emailValidator({ email });

  if (errorMessage) {
    throw new CustomError(errorMessage, 400);
  }

  const normalizedEmail = email.trim().toLowerCase();
  const { token, tokenHash } = generateVerificationToken();
  const now = Date.now();

  // rate limit: only update if the user is unverified AND the cooldown has passed.
  // doing the check and the update in one query means two requests sent at the
  // same moment can't both get through
  const user = await User.findOneAndUpdate(
    {
      email: normalizedEmail,
      isVerified: false,
      ...cooldownPassedFilter(now),
    },
    {
      verificationTokenHash: tokenHash,
      tokenExpiration: new Date(now + FIFTEEN_MINS),
      lastVerificationSent: new Date(now),
    },

    { returnDocument: "after" },
  );

  if (!user) {
    // update didn't happen, find out why
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (!existingUser) {
      throw new CustomError("account not found, please sign up", 404);
    }

    if (existingUser.isVerified) {
      throw new CustomError("email already verified, please sign in", 400);
    }

    throwCooldownError(existingUser.lastVerificationSent, now, res);
  }

  await sendVerificationEmail(user, token, new Date(now));

  res.status(200).json({
    success: true,
    message: "verification link sent, check your email!",
    retryAfter: RESEND_COOLDOWN / 1000,
  });
};

export const sendForgotPasswordOtp = async (req, res) => {
  const { email } = req.body;

  const errorMessage = emailValidator({ email });

  if (errorMessage) {
    throw new CustomError(errorMessage, 400);
  }

  const normalizedEmail = email.trim().toLowerCase();
  const { otp, otpHash } = generateResetOtp();
  const now = Date.now();

  // rate limit: only update if the user is verified AND the cooldown has passed.
  // check and update happen in one query so parallel requests can't both send an email
  const user = await User.findOneAndUpdate(
    {
      email: normalizedEmail,
      isVerified: true,
      ...cooldownPassedFilter(now, RESET_OTP.lastSent),
    },
    newOtpUpdate(RESET_OTP, otpHash, now),
    { returnDocument: "after" },
  );

  if (!user) {
    // update didn't happen, find out why
    const existingUser = await User.findOne({ email: normalizedEmail }).select("+lastResetOtpSent");

    if (!existingUser) {
      throw new CustomError("account not found, please sign up", 404);
    }

    if (!existingUser.isVerified) {
      throw new CustomError("please verify your email first, check your inbox or request a new link", 403);
    }

    throwCooldownError(existingUser.lastResetOtpSent, now, res, "otp");
  }

  await sendOtpEmail({
    user,
    to: user.email,
    fields: RESET_OTP,
    sentAt: new Date(now),
    subject: "Your DevTinder password reset code",
    htmlBody: forgotPasswordOtp({ name: user.name, otp, expiresInMins: OTP_EXPIRY_MINS }),
  });

  res.status(200).json({
    success: true,
    message: "otp sent, check your email!",
    retryAfter: RESEND_COOLDOWN / 1000,
  });
};

export const resetPassword = async (req, res) => {
  const { email, otp, password } = req.body;

  const errorMessage = resetPasswordValidator({ email, otp, password });

  if (errorMessage) {
    throw new CustomError(errorMessage, 400);
  }

  const normalizedEmail = email.trim().toLowerCase();

  const user = await claimOtpAttempt({ email: normalizedEmail }, RESET_OTP);

  if (!user) {
    throw new CustomError("invalid or expired otp, please request a new one", 400);
  }

  assertOtpValid(user, RESET_OTP, otp);

  // otp is single use, clear it along with the new password
  user.password = password; // hashed by the pre save hook
  user.resetPasswordOtpHash = undefined;
  user.resetPasswordOtpExpiration = undefined;
  user.resetPasswordOtpAttempts = 0;
  // logs out every session that was signed in before this reset
  user.passwordChangedAt = new Date();
  // the otp proved the user owns the email, so a lockout (maybe caused by someone else) ends here
  user.set(CLEAR_ALL_LOCKS);
  await user.save();

  res.status(200).json({
    success: true,
    message: "password reset successfully, please sign in with your new password",
  });
};

// ==================================== CHANGE PASSWORD ====================================
export const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const errorMessage = changePasswordValidator({ currentPassword, newPassword });

  if (errorMessage) {
    throw new CustomError(errorMessage, 400);
  }

  if (currentPassword === newPassword) {
    throw new CustomError("new password must be different from the current one", 400);
  }

  const user = await assertPassword(req.user._id, currentPassword, res);

  user.password = newPassword; // hashed by the pre save hook
  // logs out every other session; the new cookie below keeps this one signed in
  user.passwordChangedAt = new Date();
  // an unused forgot password otp shouldn't outlive the password it was meant to reset
  user.resetPasswordOtpHash = undefined;
  user.resetPasswordOtpExpiration = undefined;
  user.resetPasswordOtpAttempts = 0;
  await user.save();

  disconnectUser(user._id);
  setTokenInCookie(user, res);

  res.status(200).json({
    success: true,
    message: "password changed successfully",
  });
};

// ==================================== CHANGE EMAIL ====================================
// the account email only changes after the otp sent to the NEW address is verified.
// until then the new address sits in pendingEmail, so cancelling never has to restore anything

// every field of an in-progress change, cleared on verify and cancel.
// lastEmailChangeOtpSent stays so request + cancel can't be looped to spam an inbox
const CLEAR_EMAIL_CHANGE = {
  pendingEmail: 1,
  emailChangeOtpHash: 1,
  emailChangeOtpExpiration: 1,
  emailChangeOtpAttempts: 1,
};

const sendEmailChangeOtp = (user, to, otp, now) =>
  sendOtpEmail({
    user,
    to,
    fields: EMAIL_CHANGE_OTP,
    sentAt: new Date(now),
    subject: "Your DevTinder email change code",
    htmlBody: emailChangeOtp({ name: user.name, otp, expiresInMins: OTP_EXPIRY_MINS }),
  });

// step 1: password check + otp to the new address
export const requestEmailChange = async (req, res) => {
  const { newEmail, password } = req.body;

  const errorMessage = changeEmailValidator({ newEmail, password });

  if (errorMessage) {
    throw new CustomError(errorMessage, 400);
  }

  const normalizedEmail = newEmail.trim().toLowerCase();

  if (normalizedEmail === req.user.email) {
    throw new CustomError("this is already your email", 400);
  }

  await assertPassword(req.user._id, password, res);

  if (await User.exists({ email: normalizedEmail })) {
    throw new CustomError("this email is already in use", 409);
  }

  const { otp, otpHash } = generateResetOtp();
  const now = Date.now();

  // rate limit: check the cooldown and save the new otp in one query,
  // so parallel requests can't both send an email
  const user = await User.findOneAndUpdate(
    { _id: req.user._id, ...cooldownPassedFilter(now, EMAIL_CHANGE_OTP.lastSent) },
    { pendingEmail: normalizedEmail, ...newOtpUpdate(EMAIL_CHANGE_OTP, otpHash, now) },
    { returnDocument: "after", runValidators: true },
  );

  if (!user) {
    const existingUser = await User.findById(req.user._id).select(`+${EMAIL_CHANGE_OTP.lastSent}`);
    throwCooldownError(existingUser?.[EMAIL_CHANGE_OTP.lastSent], now, res, "otp");
  }

  await sendEmailChangeOtp(user, normalizedEmail, otp, now);

  res.status(200).json({
    success: true,
    message: `otp sent to ${normalizedEmail}, check your email!`,
    pendingEmail: normalizedEmail,
    retryAfter: RESEND_COOLDOWN / 1000,
  });
};

// a new otp for the change already in progress
export const resendEmailChangeOtp = async (req, res) => {
  const { otp, otpHash } = generateResetOtp();
  const now = Date.now();

  const user = await User.findOneAndUpdate(
    {
      _id: req.user._id,
      pendingEmail: { $exists: true },
      ...cooldownPassedFilter(now, EMAIL_CHANGE_OTP.lastSent),
    },
    newOtpUpdate(EMAIL_CHANGE_OTP, otpHash, now),
    { returnDocument: "after" },
  ).select("+pendingEmail");

  if (!user) {
    const existingUser = await User.findById(req.user._id).select(`+pendingEmail +${EMAIL_CHANGE_OTP.lastSent}`);

    if (!existingUser?.pendingEmail) {
      throw new CustomError("no email change in progress", 400);
    }

    throwCooldownError(existingUser[EMAIL_CHANGE_OTP.lastSent], now, res, "otp");
  }

  await sendEmailChangeOtp(user, user.pendingEmail, otp, now);

  res.status(200).json({
    success: true,
    message: `otp sent to ${user.pendingEmail}, check your email!`,
    pendingEmail: user.pendingEmail,
    retryAfter: RESEND_COOLDOWN / 1000,
  });
};

// step 2: the email changes only here, after the otp checks out
export const verifyEmailChange = async (req, res) => {
  const { otp } = req.body;

  const errorMessage = otpValidator({ otp });

  if (errorMessage) {
    throw new CustomError(errorMessage, 400);
  }

  const user = await claimOtpAttempt(
    { _id: req.user._id, pendingEmail: { $exists: true } },
    EMAIL_CHANGE_OTP,
    "+pendingEmail",
  );

  if (!user) {
    throw new CustomError("invalid or expired otp, please request a new one", 400);
  }

  assertOtpValid(user, EMAIL_CHANGE_OTP, otp);

  const newEmail = user.pendingEmail;

  // match on the otp we just verified, so a resend or cancel in between wins
  let updated;
  try {
    updated = await User.findOneAndUpdate(
      { _id: user._id, pendingEmail: newEmail, emailChangeOtpHash: user.emailChangeOtpHash },
      { $set: { email: newEmail }, $unset: CLEAR_EMAIL_CHANGE },
      { returnDocument: "after" },
    );
  } catch (error) {
    // someone else took this address after the otp was sent.
    // mongoose rewraps the duplicate key error using the schema's unique message, the original is in cause
    if (error.code === 11000 || error.cause?.code === 11000) {
      await User.updateOne({ _id: user._id }, { $unset: CLEAR_EMAIL_CHANGE });
      throw new CustomError("this email is already in use", 409);
    }
    throw error;
  }

  if (!updated) {
    throw new CustomError("invalid or expired otp, please request a new one", 400);
  }

  res.status(200).json({
    success: true,
    message: "email changed successfully",
    email: updated.email,
  });
};

// drops the change in progress; the account email was never touched
export const cancelEmailChange = async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $unset: CLEAR_EMAIL_CHANGE });

  res.status(200).json({
    success: true,
    message: "email change cancelled",
  });
};
