import { createSlice } from "@reduxjs/toolkit";
import { buildCases } from "../handlers";
import { getUser, updateProfile, updateProfilePic } from "../thunks/userThunk";
import { signout } from "../thunks/authThunk";

const userSlice = createSlice({
  name: 'user',
  initialState: {
    user: null,
    uploading: false,
    uploaded: false
  },
  reducers: {
    setUser: (state, action) => {
      state.user = action.payload
    },
    clearUser: (state) => {
      state.user = null
    },
    // merges a few fields, e.g. the email change state
    patchUser: (state, action) => {
      if (state.user) Object.assign(state.user, action.payload)
    }
  },
  extraReducers: (builder) => {
    buildCases(builder, getUser, {
      fulfilled: (state, action) => {
        state.user = action.payload
      },
      rejected: (state) => {
        state.user = null
      }
    })
    buildCases(builder, updateProfile, {
      fulfilled: (state, action) => {
        state.user = action.payload
      },
    })
    buildCases(builder, updateProfilePic, {
      pending: (state) => {
        state.uploading = true
        state.uploaded = false
      },
      fulfilled: (state, action) => {
        state.uploaded = true
        state.uploading = false
        state.user = action.payload
      },
      rejected: (state) => {
        state.uploaded = false
        state.uploading = false
      }
    })
    buildCases(builder, signout, {
      fulfilled: (state) => {
        state.user = null
      },
    })

  }
})

export const { setUser, clearUser, patchUser } = userSlice.actions
export const userReducer = userSlice.reducer
