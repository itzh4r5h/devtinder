import { Connection } from "../models/connection-model.js";
import { Conversation } from "../models/conversation-model.js";
import { Message } from "../models/message-model.js";
import { User } from "../models/user-model.js";
import { imagekitInstance } from "../utils/uploadImage.js";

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
  if (fileId && fileId !== "none") {
    try {
      await imagekitInstance.deleteFile(fileId);
    } catch (error) {
      console.error(`could not delete profile pic ${fileId}:`, error.message);
    }
  }

  await User.deleteOne({ _id: userId });
};
