import { useCallback, useEffect, useEffectEvent, useMemo, useRef } from "react";
import { useDispatch, useSelector, useStore } from "react-redux";
import { useNavigate } from "react-router";
import { toast } from "react-toastify";
import { createSocket, waitForSocketHold } from "@/api/socket";
import { httpReq, notifyPremiumRequired } from "@/api/httpReq";
import { isPremium } from "@/lib/premium";
import { SocketContext } from "./socketContext";
import { setIsLoggedIn } from "@/store/slices/authSlice";
import { clearUser, setUser } from "@/store/slices/userSlice";
import {
  chatCleared,
  messageReceived,
  presenceChanged,
  setPresenceList,
  messagesRead,
  resetChat,
  setSocketStatus,
  setTyping,
} from "@/store/slices/chatSlice";
import { getConversations, getMessages } from "@/store/thunks/chatThunk";
import { TYPING_TIMEOUT_MS } from "@/lib/chat-utils";
import { isDisconnectingHere, removeConnectionLocally } from "@/store/thunks/disconnectThunk";
import { getNotifications, requestAcceptedByMe, sentRequestAccepted } from "@/store/thunks/notificationsThunk";
import { receivedRequestRemoved, requestReceived } from "@/store/slices/requestsSlice";
import { feedUserRemoved } from "@/store/slices/feedSlice";

const ACK_TIMEOUT_MS = 10 * 1000

// one socket per logged in session. it lives here (not in redux, it isn't serializable),
// redux only holds what the ui renders: socket status, conversations, threads, typing
export const SocketProvider = ({ children }) => {
  const dispatch = useDispatch()
  const store = useStore()
  const navigate = useNavigate()
  const socketRef = useRef(null)

  const isLoggedIn = useSelector((state) => state.auth.isLoggedIn)
  const myId = useSelector((state) => state.user.user?._id)
  const isProfileCompleted = useSelector((state) => state.user.user?.isProfileCompleted)
  const hasPremium = useSelector((state) => isPremium(state.user.user))
  // presence only covers connections known when presence:list ran, so refetch when they change
  const connectionIds = useSelector((state) =>
    state.connections.connectionsData.map((conn) => conn.user._id).sort().join(",")
  )

  // the backend refuses the handshake without premium or with an incomplete profile anyway
  const canChat = Boolean(isLoggedIn && myId && hasPremium && isProfileCompleted)

  // starting online state of all connections, asked on every (re)connect
  const requestPresence = useCallback(
    (socket) => {
      // the server's handlers read (payload, ack), so an empty payload is needed
      socket.timeout(ACK_TIMEOUT_MS).emit("presence:list", {}, (err, res) => {
        if (!err && res?.success) dispatch(setPresenceList(res.users))
      })
    },
    [dispatch]
  )

  const onSessionExpired = useEffectEvent((message) => {
    toast.error(message || "session expired, please signin!")
    // logging out here also tears the socket down (canChat becomes false)
    dispatch(setIsLoggedIn(false))
    dispatch(clearUser())
    navigate("/signin", { replace: true })
  })

  useEffect(() => {
    if (!canChat) return

    const socket = createSocket()
    socketRef.current = socket
    const typingTimers = new Map()
    let hasConnected = false
    // set on cleanup, so an async handler can't revive a torn down socket
    let disposed = false

    const clearTypingTimer = (userId) => {
      clearTimeout(typingTimers.get(userId))
      typingTimers.delete(userId)
    }

    // events sent while we were offline are lost, so fetch the latest state again
    const resync = () => {
      dispatch(getConversations())
      const { activeChatUserId } = store.getState().chat
      if (activeChatUserId) dispatch(getMessages({ userId: activeChatUserId }))
    }

    socket.on("connect", () => {
      dispatch(setSocketStatus({ status: "connected" }))
      requestPresence(socket)
      // badge + connections count, catches up on events missed while offline
      dispatch(getNotifications())
      if (hasConnected) resync()
      hasConnected = true
    })

    socket.on("connect_error", (err) => {
      // socket.active is false when the server's auth middleware refused us,
      // socket.io won't retry on its own then. network errors keep retrying
      if (socket.active) {
        dispatch(setSocketStatus({ status: "disconnected" }))
        return
      }
      // no / expired plan: redirect to pricing / renew, never retried
      if (err.data?.statusCode === 402) {
        dispatch(setSocketStatus({ status: "unavailable", error: err.message }))
        notifyPremiumRequired(err.data.code, err.message)
        return
      }
      if (err.data?.statusCode === 403) {
        // e.g. "please, complete your profile first" - shown on the composer, not retried
        dispatch(setSocketStatus({ status: "unavailable", error: err.message }))
        return
      }
      onSessionExpired(err.message)
    })

    socket.on("disconnect", async (reason) => {
      dispatch(setSocketStatus({ status: "disconnected" }))
      // the server drops the socket when the jwt or the premium plan expires (or the password changed),
      // check which one: an expired plan updates the user (that tears this socket down)
      if (reason === "io server disconnect") {
        try {
          // a password change in this tab: wait until its new cookie is set
          await waitForSocketHold()
          if (disposed) return
          const res = await httpReq.get("/users/me")
          if (disposed) return
          if (isPremium(res.data)) {
            socket.connect()
          } else {
            dispatch(setUser(res.data))
            notifyPremiumRequired("PREMIUM_EXPIRED", "your premium has expired, please renew to continue")
          }
        } catch {
          if (!disposed) onSessionExpired()
        }
      }
    })

    socket.on("chat:message", (message) => {
      const { conversationUsers } = store.getState().chat
      const isMine = message.sender === myId

      if (!isMine) clearTypingTimer(message.sender)

      // our own message from another tab in a conversation this tab doesn't know yet
      if (isMine && !conversationUsers[message.conversationId]) {
        dispatch(getConversations()).then(() => dispatch(messageReceived({ message, myId })))
        return
      }
      dispatch(messageReceived({ message, myId }))
    })

    socket.on("chat:typing", ({ userId }) => {
      dispatch(setTyping({ userId, typing: true }))
      clearTypingTimer(userId)
      typingTimers.set(
        userId,
        setTimeout(() => {
          typingTimers.delete(userId)
          dispatch(setTyping({ userId, typing: false }))
        }, TYPING_TIMEOUT_MS)
      )
    })

    socket.on("chat:read", (event) => {
      dispatch(messagesRead({ ...event, myId }))
    })

    // we cleared a chat in another tab
    socket.on("chat:cleared", ({ conversationId, clearedAt }) => {
      dispatch(chatCleared({ conversationId, clearedAt }))
    })

    // a connection was removed, by us (any tab) or by them: drop the card, the chat and presence.
    // an open chat with them closes by itself (Connections finds no matching connection)
    socket.on("connection:removed", (event) => {
      clearTypingTimer(event.userId)
      const removed = dispatch(removeConnectionLocally(event))
      if (removed && !isDisconnectingHere(event.connectionId)) {
        toast.info(`you are no longer connected with ${removed.user.name}`)
      }
    })

    // ---- connection requests ----
    socket.on("request:received", ({ connectionId, user }) => {
      dispatch(requestReceived({ connectionId, user }))
      // they may be on our feed right now, answer from requests instead of swiping them
      if (user?._id) dispatch(feedUserRemoved(user._id))
      toast.info(`${user?.name ?? "someone"} sent you a connection request`, { toastId: `request-${connectionId}` })
    })

    // the sender cancelled before we answered
    socket.on("request:cancelled", ({ connectionId }) => {
      dispatch(receivedRequestRemoved(connectionId))
    })

    // we accepted / rejected it, in this tab or another one
    socket.on("request:reviewed", ({ connectionId, status }) => {
      dispatch(receivedRequestRemoved(connectionId))
      if (status === "accepted") dispatch(requestAcceptedByMe())
    })

    // they accepted the request we sent
    socket.on("request:accepted", ({ connectionId, user }) => {
      dispatch(sentRequestAccepted({ connectionId }))
      toast.success(`${user?.name ?? "someone"} accepted your request`, { toastId: `accepted-${connectionId}` })
    })

    socket.on("presence:online", ({ userId }) => {
      dispatch(presenceChanged({ userId, online: true }))
    })

    socket.on("presence:offline", ({ userId, lastSeenAt }) => {
      dispatch(presenceChanged({ userId, online: false, lastSeenAt }))
    })

    dispatch(setSocketStatus({ status: "connecting" }))
    dispatch(getConversations())
    socket.connect()

    return () => {
      disposed = true
      typingTimers.forEach(clearTimeout)
      socket.removeAllListeners()
      socket.disconnect()
      socketRef.current = null
      dispatch(resetChat())
    }
  }, [canChat, myId, dispatch, store, requestPresence])

  // connections changed (e.g. a request was accepted), get their presence too
  useEffect(() => {
    const socket = socketRef.current
    if (socket?.connected && connectionIds) requestPresence(socket)
  }, [connectionIds, requestPresence])

  // resolves with the server's ack ({ success, ... }), never rejects
  const emitWithAck = useCallback(
    (event, payload) =>
      new Promise((resolve) => {
        const socket = socketRef.current
        if (!socket?.connected) {
          resolve({ success: false, message: "you are offline, reconnecting..." })
          return
        }
        socket.timeout(ACK_TIMEOUT_MS).emit(event, payload, (err, res) => {
          resolve(err ? { success: false, message: "server didn't respond, try again" } : res)
        })
      }),
    []
  )

  // fire and forget (typing), dropped while offline
  const emit = useCallback((event, payload) => {
    const socket = socketRef.current
    if (socket?.connected) socket.volatile.emit(event, payload)
  }, [])

  const value = useMemo(() => ({ emitWithAck, emit }), [emitWithAck, emit])

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>
}
