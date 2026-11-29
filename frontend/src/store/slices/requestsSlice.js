import { createSlice } from "@reduxjs/toolkit";
import { buildCases } from "../handlers";
import { getReceviedRequests, getSentRequests } from "../thunks/requestsThunk";
import { signout } from "../thunks/authThunk";

const initialState = {
  received: [],
  sent: [],
  // pending received requests, the navbar badge. from /connection/notifications, kept in
  // sync by the request:* socket events and set exactly whenever the received list loads
  pendingCount: 0,
  // received request ids already counted in / out. the http response and the socket event
  // (and other tabs) can report the same change, these keep each one counted once
  countedIn: {},
  countedOut: {},
}

const hasReceived = (state, connectionId) => state.received.some((req) => req.connectionId === connectionId)

const requestsSlice = createSlice({
  name: "requests",
  initialState,
  reducers: {
    setPendingCount: (state, action) => {
      state.pendingCount = Math.max(0, action.payload)
      state.countedIn = {}
      state.countedOut = {}
    },
    // request:received - someone sent us a request
    requestReceived: (state, action) => {
      const { connectionId, user } = action.payload
      if (state.countedIn[connectionId] || hasReceived(state, connectionId)) return
      state.countedIn[connectionId] = true
      state.received.unshift({ connectionId, user })
      state.pendingCount += 1
    },
    // we accepted / rejected it (any tab), or the sender cancelled it
    receivedRequestRemoved: (state, action) => {
      const connectionId = action.payload
      if (state.countedOut[connectionId]) return
      state.countedOut[connectionId] = true
      state.received = state.received.filter((req) => req.connectionId !== connectionId)
      state.pendingCount = Math.max(0, state.pendingCount - 1)
    },
    // we cancelled it, or the other user accepted it
    sentRequestRemoved: (state, action) => {
      state.sent = state.sent.filter((req) => req.connectionId !== action.payload)
    },
  },
  extraReducers: (builder) => {
    buildCases(builder, getReceviedRequests, {
      pending: () => {},
      fulfilled: (state, action) => {
        state.received = action.payload
        // the full list is the exact count
        state.pendingCount = action.payload.length
        state.countedIn = {}
        state.countedOut = {}
      },
      rejected: (state) => {
        state.received = []
      }
    })

    buildCases(builder, getSentRequests, {
      pending: () => {},
      fulfilled: (state, action) => {
        state.sent = action.payload
      },
      rejected: (state) => {
        state.sent = []
      }
    })

    buildCases(builder, signout, {
      fulfilled: () => initialState,
    })
  }
})

export const { setPendingCount, requestReceived, receivedRequestRemoved, sentRequestRemoved } = requestsSlice.actions
export const requestsReducer = requestsSlice.reducer
