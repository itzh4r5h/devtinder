import { Connection } from "../models/connection-model.js";
import { Conversation } from "../models/conversation-model.js";
import { Message } from "../models/message-model.js";
import { User } from "../models/user-model.js";
import { deleteFromImageKit } from "../utils/uploadImage.js";
import { CustomError } from "../middlewares/error-middleware.js";
import { PASSWORD_CHECK_LOCK, verifyPasswordWithLockout } from "./lockout-service.js";

// re-checks the password for sensitive account actions (change password/email, delete account).
// 5 wrong passwords lock these actions for 30 minutes. 400, not 401, so the frontend
// doesn't treat a wrong password as a logged out session.
// returns the user with the password hash loaded
export const assertPassword = (userId, password, res) =>
  verifyPasswordWithLockout({
    filter: { _id: userId },
    password,
    lock: PASSWORD_CHECK_LOCK,
    res,
    notFound: new CustomError("invalid session, please signin!", 401),
    wrong: new CustomError("incorrect password", 400),
  });

// deletes a user and everything that belongs to them; payment records are kept for accounting
// the user document goes last, so a failure halfway can be retried on the next run
export const deleteUserCascade = async (user) => {
  const userId = user._id;

  // everyone this user was connected to loses one connection
  const accepted = await Connection.find({
    $or: [{ fromUser: userId }, { toUser: userId }],
    status: "accepted",
  })
    .select("fromUser toUser")
    .lean();

  const otherUserIds = accepted.map((c) => (c.fromUser.equals(userId) ? c.toUser : c.fromUser));
  if (otherUserIds.length) {
    await User.updateMany(
      { _id: { $in: otherUserIds }, connections: { $gt: 0 } },
      { $inc: { connections: -1 } },
    );
  }

  // every request in either direction and with any status
  await Connection.deleteMany({ $or: [{ fromUser: userId }, { toUser: userId }] });

  const conversationIds = await Conversation.find({ participants: userId }).distinct("_id");
  if (conversationIds.length) {
    await Message.deleteMany({ conversation: { $in: conversationIds } });
    await Conversation.deleteMany({ _id: { $in: conversationIds } });
  }

  // a stale image shouldn't block the account deletion
  const fileId = user.profilePic?.fileId;
  try {
    await deleteFromImageKit(fileId);
  } catch (error) {
    console.error(`could not delete profile pic ${fileId}:`, error.message);
  }

  await User.deleteOne({ _id: userId });
};
