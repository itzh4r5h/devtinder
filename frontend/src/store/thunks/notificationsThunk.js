import { httpReq } from "@/api/httpReq";
import { setPendingCount, sentRequestRemoved } from "../slices/requestsSlice";
import { patchUser } from "../slices/userSlice";
import { getConnections } from "./connectionThunk";

// kept apart from requestsThunk: requestsSlice imports that file, and this one imports the slice

// counts on every (re)connect. socket events aren't replayed, so a tab that was offline
// (asleep, reconnecting) catches up here:
// - pending requests from /connection/notifications (unread messages come from
//   GET /chat/conversations, fetched at the same time)
// - the connections count from /users/me, it only changes on socket events otherwise
// quiet on failure, the values stay as they were and the next reconnect tries again
export const getNotifications = () => async (dispatch) => {
  const [notifications, me] = await Promise.allSettled([
    httpReq.get("/connection/notifications"),
    httpReq.get("/users/me"),
  ])
  if (notifications.status === "fulfilled") {
    dispatch(setPendingCount(notifications.value.data.pendingRequests ?? 0))
  }
  if (me.status === "fulfilled" && typeof me.value.data?.connections === "number") {
    dispatch(patchUser({ connections: me.value.data.connections }))
  }
}

const bumpConnections = (delta) => (dispatch, getState) => {
  const user = getState().user.user
  if (user && typeof user.connections === "number") {
    dispatch(patchUser({ connections: Math.max(0, user.connections + delta) }))
  }
}

// request:reviewed with status accepted - we accepted it here or in another tab, we have a
// new connection. each tab gets the event once, so the count goes up exactly once per tab
export const requestAcceptedByMe = () => (dispatch, getState) => {
  dispatch(bumpConnections(1))
  if (getState().connections.isConnectionsReceived) dispatch(getConnections())
}

// request:accepted - the other user accepted the request we sent
export const sentRequestAccepted = ({ connectionId }) => (dispatch, getState) => {
  dispatch(sentRequestRemoved(connectionId))
  dispatch(bumpConnections(1))
  // the list is refetched on every visit, only refresh it when it's already loaded
  if (getState().connections.isConnectionsReceived) dispatch(getConnections())
}
