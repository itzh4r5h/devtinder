import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router";
import { toast } from "react-toastify";
import { httpReq, onPremiumRequired } from "@/api/httpReq";
import { setUser } from "@/store/slices/userSlice";
import { premiumPathFromCode } from "@/lib/premium";

// handles every 402 premium error (REST interceptor + socket handshake):
// refresh the user so the guards and the socket see the plan is gone, then go to pricing / renew
export const usePremiumRedirect = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()

  useEffect(
    () =>
      onPremiumRequired(async (code, message) => {
        // several requests can fail at once, the toast id shows it only once
        toast.info(message || "premium is required", { toastId: "premium-required" })
        try {
          const res = await httpReq.get("/users/me")
          dispatch(setUser(res.data))
        } catch {
          // the redirect below still applies, auth errors are handled elsewhere
        }
        navigate(premiumPathFromCode(code), { replace: true })
      }),
    [dispatch, navigate]
  )
}
