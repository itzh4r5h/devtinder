import { User } from "../models/user-model.js";
import { CustomError } from "../middlewares/error-middleware.js";

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

const MAX_WRONG_PASSWORDS = 5;

// each check keeps its own counter, so a lock on one doesn't block the other
export const SIGNIN_LOCK = {
  attempts: "signinFailedAttempts",
  lockedUntil: "signinLockedUntil",
  durationMs: 24 * HOUR,
};
export const PASSWORD_CHECK_LOCK = {
  attempts: "passwordCheckFailedAttempts",
  lockedUntil: "passwordCheckLockedUntil",
  durationMs: 30 * MINUTE,
};

// clears both locks, e.g. after a password reset proved the user owns the email
export const CLEAR_ALL_LOCKS = {
  [SIGNIN_LOCK.attempts]: 0,
  [SIGNIN_LOCK.lockedUntil]: null,
  [PASSWORD_CHECK_LOCK.attempts]: 0,
  [PASSWORD_CHECK_LOCK.lockedUntil]: null,
};

const formatWait = (ms) => {
  const mins = Math.max(1, Math.ceil(ms / MINUTE));
  if (mins < 60) return `${mins} minute${mins === 1 ? "" : "s"}`;
  const hours = Math.ceil(mins / 60);
  return `${hours} hour${hours === 1 ? "" : "s"}`;
};

// 429 with how long the lock lasts, also sets the Retry-After header
const lockedError = (lockedUntil, res, now) => {
  const waitMs = lockedUntil.getTime() - now;
  res.set("Retry-After", String(Math.max(1, Math.ceil(waitMs / 1000))));
  return new CustomError(`too many wrong passwords, try again in ${formatWait(waitMs)}`, 429, "ACCOUNT_LOCKED");
};

// counts this guess BEFORE the password is compared, in one query, so parallel requests
// can't get more than MAX_WRONG_PASSWORDS guesses. the guess that reaches the limit sets
// the lock right away; a correct password clears it again.
// returns null if no user matches or the user is locked right now
const claimAttempt = (filter, lock, now) => {
  const attempts = `$${lock.attempts}`;
  const lockedUntil = `$${lock.lockedUntil}`;

  return User.findOneAndUpdate(
    {
      ...filter,
      // not locked, or the lock has run out (null also matches a missing field)
      $or: [{ [lock.lockedUntil]: null }, { [lock.lockedUntil]: { $lte: now } }],
    },
    [
      {
        $set: {
          // an expired lock starts a fresh count
          [lock.attempts]: {
            $cond: [
              { $eq: [{ $type: lockedUntil }, "date"] },
              1,
              { $add: [{ $ifNull: [attempts, 0] }, 1] },
            ],
          },
        },
      },
      {
        $set: {
          [lock.lockedUntil]: {
            $cond: [{ $gte: [attempts, MAX_WRONG_PASSWORDS] }, new Date(now.getTime() + lock.durationMs), null],
          },
        },
      },
    ],
    { returnDocument: "after", updatePipeline: true },
  ).select(`+password +${lock.attempts} +${lock.lockedUntil}`);
};

// checks the password with a lockout after MAX_WRONG_PASSWORDS wrong guesses in a row.
// notFound / wrong are the errors to throw, so signin can keep "invalid credentials" vague.
// returns the user with the password hash loaded
export const verifyPasswordWithLockout = async ({ filter, password, lock, res, notFound, wrong }) => {
  const now = new Date();
  const user = await claimAttempt(filter, lock, now);

  if (!user) {
    const existing = await User.findOne(filter).select(`+${lock.lockedUntil}`).lean();
    const lockedUntil = existing?.[lock.lockedUntil];

    if (lockedUntil && lockedUntil > now) throw lockedError(lockedUntil, res, now.getTime());
    throw notFound;
  }

  if (await user.verifyPassword(password)) {
    await User.updateOne({ _id: user._id }, { $set: { [lock.attempts]: 0, [lock.lockedUntil]: null } });
    user[lock.attempts] = 0;
    user[lock.lockedUntil] = null;
    return user;
  }

  // this was the guess that hit the limit
  if (user[lock.lockedUntil]) throw lockedError(user[lock.lockedUntil], res, now.getTime());

  const attemptsLeft = MAX_WRONG_PASSWORDS - user[lock.attempts];
  throw new CustomError(
    `${wrong.message}, ${attemptsLeft} attempt${attemptsLeft === 1 ? "" : "s"} left`,
    wrong.statusCode,
  );
};
