import { createSlice } from "@reduxjs/toolkit";
import { buildCases } from "../handlers";
import { getUsers } from "../thunks/feedThunk";

const feedSlice = createSlice({
  name: "feed",
  initialState: {
    userLoading: false,
    users: [],
    currentPage: 1,
    totalUsers: 0,
    // users to take off the cards already on screen, e.g. they just sent us a request
    // (accept / reject it from requests instead of swiping them again)
    removedUserIds: {},
  },
  reducers: {
    feedUserRemoved: (state, action) => {
      state.removedUserIds[action.payload] = true
    },
  },
  extraReducers: (builder) => {
    buildCases(builder, getUsers, {
      pending: (state) => {
        state.userLoading = true
        state.users = []
        state.currentPage = 1
        state.totalUsers = 0
        // a fresh page from the backend already leaves them out
        state.removedUserIds = {}
      },
      fulfilled: (state, action) => {
        const { users, currentPage, totalUsers } = action.payload
        state.userLoading = false
        state.users = users
        state.currentPage = currentPage
        state.totalUsers = totalUsers
      },
      rejected: (state) => {
        state.userLoading = false
        state.users = []
        state.currentPage = 1
        state.totalUsers = 0
      }
    })
  }
})

export const { feedUserRemoved } = feedSlice.actions

export const feedReducer = feedSlice.reducer
