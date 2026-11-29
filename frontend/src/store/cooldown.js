// converts the backend's retryAfter (seconds) into a timestamp a countdown can use
export const toAvailableAt = (retryAfterSecs) => Date.now() + Number(retryAfterSecs) * 1000

const retryAfterOf = (error) => error.response?.headers?.["retry-after"]

// on a 429 the backend sends a Retry-After header, store it so the countdown is right.
// setAction is the slice action that stores that cooldown
export const rememberCooldown = (error, dispatch, setAction) => {
  const retryAfter = retryAfterOf(error)
  if (error.response?.status === 429 && retryAfter && error.response.data?.code !== "ACCOUNT_LOCKED") {
    dispatch(setAction(toAvailableAt(retryAfter)))
  }
}

// too many wrong passwords: 429 { code: ACCOUNT_LOCKED } + Retry-After, store when it unlocks
export const rememberLock = (error, dispatch, setAction) => {
  const retryAfter = retryAfterOf(error)
  if (error.response?.status === 429 && error.response.data?.code === "ACCOUNT_LOCKED" && retryAfter) {
    dispatch(setAction(toAvailableAt(retryAfter)))
  }
}
