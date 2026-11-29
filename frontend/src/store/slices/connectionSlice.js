import { createSlice } from "@reduxjs/toolkit";
import { buildCases } from "../handlers";
import { getConnections } from "../thunks/connectionThunk";

const connectionSlice = createSlice({
  name: "connections",
  initialState: {
    connectionsData: [],
    isConnectionsReceived: false
  },
  reducers: {
    connectionRemoved: (state, action) => {
      state.connectionsData = state.connectionsData.filter((conn) => conn.connectionId !== action.payload)
    },
  },
  extraReducers: (builder) => {
    buildCases(builder, getConnections, {
      pending: (state) => {
        state.isConnectionsReceived = false
      },
      fulfilled: (state, action) => {
        state.connectionsData = action.payload
        state.isConnectionsReceived = true
      },
      rejected: (state) => {
        state.connectionsData = []
        state.isConnectionsReceived = false
      }
    })

  }
})

export const { connectionRemoved } = connectionSlice.actions
export const connectionReducer = connectionSlice.reducer
