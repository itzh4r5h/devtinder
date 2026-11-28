import { User } from "../models/user-model.js";
import { deleteUserCascade } from "../services/account-service.js";
import { sendEmail } from "../utils/sendEmail.js";
import { accountDeletionReminder } from "../email-templates/account-deletion-reminder.js";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const RUN_EVERY = HOUR;

// one warning email per day for the last N days before deletion
const UNPAID_WARNING_DAYS = 3;
const EXPIRED_WARNING_DAYS = 5;

const BATCH_SIZE = 100;

// days left, rounded up: 3 -> 2 -> 1 as the deletion gets closer
const daysLeftAt = (deleteAt, time) => Math.ceil((deleteAt.getTime() - time) / DAY);

// ==================================== DELETION WARNINGS ====================================
// the countdown is split into 24h buckets (3, 2, 1 days left) and one email goes out per bucket,
// so a user gets exactly UNPAID_WARNING_DAYS / EXPIRED_WARNING_DAYS emails even though this runs hourly
export const sendDeletionReminders = async (now = new Date()) => {
  const time = now.getTime();

  const users = await User.find({
    scheduledDeletionAt: { $gt: now },
    $or: [
      // never paid
      {
        premiumExpiresAt: null,
        scheduledDeletionAt: { $gt: now, $lte: new Date(time + UNPAID_WARNING_DAYS * DAY) },
      },
      // paid before, plan has run out
      {
        premiumExpiresAt: { $lte: now },
        scheduledDeletionAt: { $gt: now, $lte: new Date(time + EXPIRED_WARNING_DAYS * DAY) },
      },
    ],
  }).select("name email premiumExpiresAt scheduledDeletionAt +lastDeletionReminderAt");

  let sent = 0;

  for (const user of users) {
    const daysLeft = daysLeftAt(user.scheduledDeletionAt, time);
    const last = user.lastDeletionReminderAt;

    // already warned inside this day's bucket
    if (last && daysLeftAt(user.scheduledDeletionAt, last.getTime()) <= daysLeft) continue;

    const isExpired = Boolean(user.premiumExpiresAt);

    const error = await sendEmail({
      from: "no-reply",
      to: user.email,
      subject: `Your DevTinder account will be deleted in ${daysLeft === 1 ? "1 day" : `${daysLeft} days`}`,
      htmlBody: accountDeletionReminder({
        name: user.name,
        daysLeft,
        isExpired,
        actionUrl: `${process.env.FRONTEND_URL}/${isExpired ? "renew" : "pricing"}`,
      }),
    });

    // only count it as sent if it actually went out, the next run retries otherwise
    if (error) {
      console.error(`deletion reminder to ${user._id} failed:`, error.message ?? error);
      continue;
    }

    await User.updateOne({ _id: user._id }, { $set: { lastDeletionReminderAt: now } });
    sent++;
  }

  return sent;
};

// ==================================== DELETION ====================================
export const deleteDueAccounts = async (now = new Date()) => {
  let deleted = 0;

  // in batches; a user that fails is skipped and retried on the next run
  const failed = [];
  for (;;) {
    const users = await User.find({
      _id: { $nin: failed },
      scheduledDeletionAt: { $lte: now },
      // never delete someone who is premium right now, whatever the schedule says
      $or: [{ premiumExpiresAt: null }, { premiumExpiresAt: { $lte: now } }],
    })
      .select("profilePic")
      .limit(BATCH_SIZE);

    if (!users.length) break;

    for (const user of users) {
      try {
        await deleteUserCascade(user);
        deleted++;
      } catch (error) {
        console.error(`could not delete user ${user._id}:`, error);
        failed.push(user._id);
      }
    }
  }

  return deleted;
};

export const runAccountCleanup = async (now = new Date()) => {
  try {
    const reminders = await sendDeletionReminders(now);
    const deleted = await deleteDueAccounts(now);
    if (reminders || deleted) {
      console.log(`account cleanup: ${reminders} reminders sent, ${deleted} accounts deleted`);
    }
  } catch (error) {
    console.error("account cleanup failed:", error);
  }
};

// runs once on startup, then every hour (single server only)
let running = false;
export const startAccountCleanup = () => {
  const tick = async () => {
    if (running) return;
    running = true;
    await runAccountCleanup();
    running = false;
  };

  tick();
  return setInterval(tick, RUN_EVERY);
};
