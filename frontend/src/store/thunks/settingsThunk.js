import { httpReq } from "@/api/httpReq";
import { holdSocketReconnect } from "@/api/socket";
import { asyncThunkHandler } from "../handlers";
import { rememberCooldown, rememberLock, toAvailableAt } from "../cooldown";
import { setEmailOtpAvailableAt, setIsLoggedIn, setSettingsLockedUntil } from "../slices/authSlice";
import { clearUser, patchUser, setUser } from "../slices/userSlice";
import { resetChat } from "../slices/chatSlice";

// change password, change email and delete account share one lock (5 wrong passwords, 30 min).
// these are 400 / 429, never 401, so the user stays logged in
const rememberSettingsLock = (error, dispatch) => rememberLock(error, dispatch, setSettingsLockedUntil)

const NO_CHANGE_IN_PROGRESS = "no email change in progress"

// the pending change is gone on the server (cancelled elsewhere, address taken meanwhile),
// refetch the user so the card goes back to the first step
const refreshIfChangeCleared = async (error, dispatch) => {
  const { status, data } = error.response ?? {}
  if (status === 409 || data?.message?.toLowerCase().includes(NO_CHANGE_IN_PROGRESS)) {
    try {
      dispatch(setUser((await httpReq.get("/users/me")).data))
    } catch {
      // the next page load picks it up
    }
  }
}

export const changePassword = asyncThunkHandler("settings/change_password", async (passwords, dispatch) => {
  try {
    // the server drops this tab's socket, the reconnect waits for the new cookie from this request
    const res = await holdSocketReconnect(httpReq.patch("/auth/change-password", passwords))
    return { message: res.data.message, data: { success: true } }
  } catch (error) {
    rememberSettingsLock(error, dispatch)
    throw error
  }
})

// step 1: sends the otp to the new address, the account email only changes after verifying
export const requestEmailChange = asyncThunkHandler("settings/request_email_change", async ({ newEmail, password }, dispatch) => {
  try {
    const res = await httpReq.post("/auth/change-email", { newEmail, password })
    const data = res.data
    dispatch(setEmailOtpAvailableAt(toAvailableAt(data.retryAfter)))
    dispatch(patchUser({ emailChangeInProgress: true, pendingEmail: data.pendingEmail }))
    return { message: data.message, data: { pendingEmail: data.pendingEmail } }
  } catch (error) {
    rememberSettingsLock(error, dispatch)
    rememberCooldown(error, dispatch, setEmailOtpAvailableAt)
    throw error
  }
})

export const resendEmailChange = asyncThunkHandler("settings/resend_email_change", async (_, dispatch) => {
  try {
    const res = await httpReq.post("/auth/change-email/resend")
    const data = res.data
    dispatch(setEmailOtpAvailableAt(toAvailableAt(data.retryAfter)))
    dispatch(patchUser({ pendingEmail: data.pendingEmail }))
    return { message: data.message || "code sent again", data: { pendingEmail: data.pendingEmail } }
  } catch (error) {
    rememberCooldown(error, dispatch, setEmailOtpAvailableAt)
    await refreshIfChangeCleared(error, dispatch)
    throw error
  }
})

export const verifyEmailChange = asyncThunkHandler("settings/verify_email_change", async (otp, dispatch) => {
  try {
    const res = await httpReq.post("/auth/change-email/verify", { otp })
    const data = res.data
    dispatch(patchUser({ email: data.email, emailChangeInProgress: false, pendingEmail: null }))
    dispatch(setEmailOtpAvailableAt(0))
    return { message: data.message, data: { email: data.email } }
  } catch (error) {
    await refreshIfChangeCleared(error, dispatch)
    throw error
  }
})

export const cancelEmailChange = asyncThunkHandler("settings/cancel_email_change", async (_, dispatch) => {
  const res = await httpReq.delete("/auth/change-email")
  dispatch(patchUser({ emailChangeInProgress: false, pendingEmail: null }))
  dispatch(setEmailOtpAvailableAt(0))
  return { message: res.data.message, data: { success: true } }
})

// the backend clears the cookie and drops the sockets, so clear everything client side too.
// logging out also tears this tab's socket down (SocketProvider's canChat turns false)
export const deleteAccount = asyncThunkHandler("settings/delete_account", async (password, dispatch) => {
  try {
    const res = await httpReq.delete("/users/me", { data: { password } })
    dispatch(setIsLoggedIn(false))
    dispatch(clearUser())
    dispatch(resetChat())
    dispatch(setSettingsLockedUntil(0))
    return { message: res.data.message || "account deleted", data: { success: true } }
  } catch (error) {
    rememberSettingsLock(error, dispatch)
    throw error
  }
})
