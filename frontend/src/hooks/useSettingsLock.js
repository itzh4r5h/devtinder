import { useSelector } from "react-redux";
import { useCountdown } from "./useCountdown";

// "29 min", "45s", "~23 h"
export const formatLockTime = (seconds) => {
  if (seconds >= 3600) return `~${Math.ceil(seconds / 3600)} h`
  if (seconds >= 60) return `${Math.ceil(seconds / 60)} min`
  return `${seconds}s`
}

// seconds until change password / change email / delete account unlock, 0 when not locked
export const useSettingsLock = () => {
  const lockedUntil = useSelector((state) => state.auth.settingsLockedUntil)
  return useCountdown(lockedUntil)
}
