import axios from "axios";
import { isPremiumErrorCode } from "@/lib/premium";

export const httpReq = axios.create({
  baseURL: location.hostname === 'localhost' ? 'http://localhost:5000/api/v1/' : '/api/v1/',
  withCredentials: true,
})

// ==================================== 402 PREMIUM GATING ====================================
// feature routes answer 402 { code: PREMIUM_REQUIRED | PREMIUM_EXPIRED } without an active plan.
// the handler (redirect to pricing / renew) needs the router, so the app registers it here
// instead of this file importing the router (that would be a circular import)
let premiumRequiredHandler = null

export const onPremiumRequired = (handler) => {
  premiumRequiredHandler = handler
  return () => {
    if (premiumRequiredHandler === handler) premiumRequiredHandler = null
  }
}

// also used by the socket when its handshake gets a 402
export const notifyPremiumRequired = (code, message) => {
  premiumRequiredHandler?.(code, message)
}

export const isPremiumError = (error) =>
  error?.response?.status === 402 && isPremiumErrorCode(error.response.data?.code)

httpReq.interceptors.response.use(
  (response) => response,
  (error) => {
    if (isPremiumError(error)) {
      notifyPremiumRequired(error.response.data.code, error.response.data.message)
    }
    return Promise.reject(error)
  }
)
