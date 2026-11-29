import { CustomError } from "../middlewares/error-middleware.js";
import { Connection } from "../models/connection-model.js";
import { User } from "../models/user-model.js";
import { connectionReqValidator } from "../joi-validators/connnection-validators.js";
import { deleteConversation, getUnreadByUser } from "../services/chat-service.js";
import { emitToUser } from "../socket/index.js";

// the public bits of a user that request notifications carry, same fields the request lists show
const requestUser = (user) => ({
  _id: user._id,
  name: user.name,
  role: user.role,
  profilePic: user.profilePic,
  tags: user.tags,
});

// ==================================== SEND REQUEST ====================================
export const sendRequest = async (req, res) => {
  const { status, id } = req.body;
  const loggedInUserId = req.user._id;

  const errorMessage = connectionReqValidator({ status, id, isSendReq: true });

  if (errorMessage) {
    throw new CustomError(errorMessage, 400);
  }

  if (loggedInUserId.toString() === id) {
    throw new CustomError("invalid req - same user");
  }

  // only premium users with a completed profile can receive requests (same users the feed shows)
  const isToUserValid = await User.exists({
    _id: id,
    isProfileCompleted: true,
    premiumExpiresAt: { $gt: new Date() },
  });

  if (!isToUserValid) {
    throw new CustomError("invalid req", 400);
  }

  const isReqExists = await Connection.findOne({
    $or: [
      { fromUser: loggedInUserId, toUser: id },
      { fromUser: id, toUser: loggedInUserId },
    ],
  });

  if (isReqExists) {
    throw new CustomError("invalid req", 400);
  }

  const connection = await Connection.create({ fromUser: loggedInUserId, toUser: id, status });

  // live badge + list update for the receiver; an "ignored" swipe is never shown to them
  if (status === "interested") {
    emitToUser(id, "request:received", { connectionId: connection._id, user: requestUser(req.user) });
  }

  res.status(200).json({
    success: true,
    message:
      status === "interested"
        ? "connection request sent"
        : "connection ignored",
  });
};

// ==================================== VIEW SENT REQUESTS ====================================
export const viewSentRequests = async (req, res) => {
  const loggedInUserId = req.user._id;

  const sentRequests = await Connection.find({
    fromUser: loggedInUserId,
    status: "interested",
  }).populate("toUser", "name profilePic role");

  const data = sentRequests.map((connectionReq) => {
    return {
      connectionId: connectionReq._id,
      user: connectionReq.toUser,
    };
  });

  res.status(200).json({
    success: true,
    connectionRequests: data,
  });
};

// ==================================== CANCEL SENT REQUEST ====================================
export const cancelSentRequest = async (req, res) => {
  const loggedInUserId = req.user._id;

  const connectionReq = await Connection.findOneAndDelete({
    _id: req.params.connection_id,
    fromUser: loggedInUserId,
    status: "interested",
  });

  if (!connectionReq) {
    throw new CustomError("connection req not found", 404);
  }

  // the receiver's badge and pending list drop it right away
  emitToUser(connectionReq.toUser, "request:cancelled", { connectionId: connectionReq._id });

  res.status(200).json({
    success: true,
    message: ` req cancelled successfully`,
  });
};
// ==================================== REVIEW REQUEST - ACCEPT OR REJECT ====================================
export const reviewRequest = async (req, res) => {
  const { status, id } = req.body;
  const loggedInUserId = req.user._id;
  //isSendReq is toggle change validation
  const errorMessage = connectionReqValidator({ status, id, isSendReq: false });

  if (errorMessage) {
    throw new CustomError(errorMessage, 400);
  }

  // one atomic update, so a double click can't accept twice and count the connection twice
  const connectionReq = await Connection.findOneAndUpdate(
    { _id: id, toUser: loggedInUserId, status: "interested" },
    { $set: { status } },
    { returnDocument: "after", runValidators: true },
  );

  if (!connectionReq) {
    throw new CustomError("connection req not found", 404);
  }

  if (status === 'accepted') {
    await User.findByIdAndUpdate(loggedInUserId, {
      $inc: { connections: 1 },
    });
    await User.findByIdAndUpdate(connectionReq.fromUser, {
      $inc: { connections: 1 },
    });

    // the sender gets a new connection; a rejection is never pushed to them
    emitToUser(connectionReq.fromUser, "request:accepted", {
      connectionId: connectionReq._id,
      user: requestUser(req.user),
    });
  }

  // the reviewer's other tabs drop it from their pending list and badge
  emitToUser(loggedInUserId, "request:reviewed", { connectionId: connectionReq._id, status });

  res.status(200).json({
    success: true,
    message: `connection ${status} successfully`,
  });
};

// ==================================== DISCONNECT ====================================
// removes an accepted connection, permanently deletes the pair's chat and lowers both counts.
// either side can disconnect; afterwards they can find each other in the feed again
export const disconnect = async (req, res) => {
  const loggedInUserId = req.user._id;

  // one atomic delete, so a double click can't lower the counts twice
  const connection = await Connection.findOneAndDelete({
    _id: req.params.connection_id,
    status: "accepted",
    $or: [{ fromUser: loggedInUserId }, { toUser: loggedInUserId }],
  });

  if (!connection) {
    throw new CustomError("connection not found", 404);
  }

  const otherUserId = connection.fromUser.equals(loggedInUserId) ? connection.toUser : connection.fromUser;

  // never below 0, same guard as the account deletion cascade
  await User.updateMany(
    { _id: { $in: [loggedInUserId, otherUserId] }, connections: { $gt: 0 } },
    { $inc: { connections: -1 } },
  );

  const conversationId = await deleteConversation(loggedInUserId, otherUserId);

  // lets an open chat or connections list on either side update right away
  const event = { connectionId: connection._id, conversationId };
  emitToUser(loggedInUserId, "connection:removed", { ...event, userId: otherUserId });
  emitToUser(otherUserId, "connection:removed", { ...event, userId: loggedInUserId });

  res.status(200).json({
    success: true,
    message: "disconnected successfully",
    connectionId: connection._id,
  });
};

// ==================================== VIEW REVIEW REQUESTS i.e received one's ====================================
export const viewPendingReviewRequests = async (req, res) => {
  const loggedInUserId = req.user._id;

  const pendingConnectionRequests = await Connection.find({
    toUser: loggedInUserId,
    status: "interested",
  }).populate("fromUser", "name role profilePic tags");

  const data = pendingConnectionRequests.map((connectionReq) => {
    return {
      connectionId: connectionReq._id,
      user: connectionReq.fromUser,
    };
  });

  res.status(200).json({
    success: true,
    connectionRequests: data,
  });
};

// ==================================== VIEW CONNECTIONS ====================================
export const viewConnections = async (req, res) => {
  const loggedInUserId = req.user._id;

  const connections = await Connection.find({
    $or: [{ fromUser: loggedInUserId }, { toUser: loggedInUserId }],
    status: "accepted",
  })
    .populate("fromUser", "name profilePic role experience connections description tags age gender createdAt socials")
    .populate("toUser", "name profilePic role experience connections description tags age gender createdAt socials")
  const unreadByUser = await getUnreadByUser(loggedInUserId);

  const data = connections.map((conn) => {
    // if logged in user is sender then return receiver user data
    // otherwise return sender data
    const user = loggedInUserId.toString() === conn.fromUser._id.toString() ? conn.toUser : conn.fromUser;
    // unread messages from this connection, for the badge on their card
    return { user, connectionId: conn._id, unread: unreadByUser[user._id.toString()] ?? 0 };
  });

  res.status(200).json({
    success: true,
    connections: data,
  });
};

// ==================================== FEED i.e. GET ALL - NOT CONNECTED USERS ====================================
export const connectionFeed = async (req, res) => {
  const loggedInUserId = req.user._id;

  const connections = await Connection.find({
    $or: [{ fromUser: loggedInUserId }, { toUser: loggedInUserId }],
  }).select("fromUser toUser");

  const connectedUsersIds = connections.map((connection) => {
    if (loggedInUserId.toString() === connection.fromUser.toString()) {
      return connection.toUser._id;
    }
    return connection.fromUser._id;
  });

  const filter = {
    _id: { $nin: [loggedInUserId, ...connectedUsersIds] },
    isProfileCompleted: true,
    // unpaid and expired users are hidden from the feed
    premiumExpiresAt: { $gt: new Date() },
  };

  const totalUsers = await User.countDocuments(filter);
  let page = parseInt(req.query?.page) || 1;
  const limit = 15;
  const totalPages = Math.ceil(totalUsers / limit) || 1;

  if (page > totalPages) {
    page = 1;
  }

  const skip = (page - 1) * limit;

  const users = await User.find(filter)
    .select("name profilePic tags role")
    .sort({ _id: 1 })
    .skip(skip)
    .limit(limit);

  return res.status(200).json({
    users,
    currentPage: page,
    totalUsers,
  });
};

// ==================================== NOTIFICATION COUNTS ====================================
// badge counts for the navbar on page load; after that the socket events keep them live
// (request:received / request:cancelled / request:reviewed, chat:message / chat:read)
export const viewNotifications = async (req, res) => {
  const loggedInUserId = req.user._id;

  const [pendingRequests, unreadByUser] = await Promise.all([
    Connection.countDocuments({ toUser: loggedInUserId, status: "interested" }),
    getUnreadByUser(loggedInUserId),
  ]);

  res.status(200).json({
    success: true,
    pendingRequests,
    unreadMessages: Object.values(unreadByUser).reduce((sum, count) => sum + count, 0),
    unreadByUser,
  });
};
