import { createAsyncThunk } from "@reduxjs/toolkit"
import { setErrorMessage, setSuccessMessage } from "./slices/reqStatusSlice"
import { isPremiumError } from "@/api/httpReq"

export const buildCases = (builder, asyncThunk, handlers) => {
  builder.addCase(asyncThunk.pending, handlers.pending)
  builder.addCase(asyncThunk.fulfilled, handlers.fulfilled)
  builder.addCase(asyncThunk.rejected, handlers.rejected)
}

export const asyncThunkHandler = (actionType, handler) => {
  return createAsyncThunk(actionType, async (params, { dispatch, rejectWithValue }) => {
    try {
      const result = await handler(params, dispatch)
      if (result?.message) {
        dispatch(setSuccessMessage(result.message))
      }
      if (result?.data) {
        return result.data
      }
    } catch (error) {
      const errorMessage = error.response?.data?.message || "Something Went Wrong!";
      // 402 premium errors are toasted once by the premium redirect handler
      if (params !== 'auth_check' && !isPremiumError(error)) {
        dispatch(setErrorMessage(errorMessage))
      }
      return rejectWithValue(errorMessage)
    }
  })
}
