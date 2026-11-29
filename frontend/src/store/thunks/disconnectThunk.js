import { httpReq } from "@/api/httpReq";
import { asyncThunkHandler } from "../handlers";
import { connectionRemoved } from "../slices/connectionSlice";
import { conversationRemoved } from "../slices/chatSlice";
import { patchUser } from "../slices/userSlice";

// kept apart from connectionThunk: connectionSlice imports that file, and this one imports the slice

// removes a connection and its chat from the store. called by our own disconnect and by the
// "connection:removed" socket event (either user, any tab) - whichever comes first does the
// work, the second finds nothing. returns the removed connection, or null
export const removeConnectionLocally = ({ connectionId, userId, conversationId }) => (dispatch, getState) => {
  const { connectionsData } = getState().connections
  const connection = connectionsData.find(
    (conn) => conn.connectionId === connectionId || (userId && conn.user._id === userId)
  )
  if (!connection) return null

  dispatch(connectionRemoved(connection.connectionId))
  dispatch(conversationRemoved({ userId: connection.user._id, conversationId }))
  // the server lowered both users' connection count
  const user = getState().user.user
  if (user && typeof user.connections === "number") {
    dispatch(patchUser({ connections: Math.max(0, user.connections - 1) }))
  }
  return connection
}

// connections this tab is disconnecting right now. the socket event can arrive before the
// http response, this tells "we did it" apart from "they disconnected us"
const pendingDisconnects = new Set()
export const isDisconnectingHere = (connectionId) => pendingDisconnects.has(connectionId)

// also deletes the whole chat between the two users, for both of them
export const disconnectConnection = asyncThunkHandler("connections/disconnect", async ({ connectionId, userId }, dispatch) => {
  pendingDisconnects.add(connectionId)
  try {
    const res = await httpReq.delete(`/connection/${connectionId}`)
    dispatch(removeConnectionLocally({ connectionId, userId }))
    return { message: res.data.message, data: { connectionId } }
  } catch (error) {
    // already gone (they disconnected first, another tab did it): same result for us
    if (error.response?.status === 404) {
      dispatch(removeConnectionLocally({ connectionId, userId }))
      return { data: { connectionId } }
    }
    throw error
  } finally {
    pendingDisconnects.delete(connectionId)
  }
})
