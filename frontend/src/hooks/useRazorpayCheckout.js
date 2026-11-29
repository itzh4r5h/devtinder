import { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import { httpReq } from "@/api/httpReq";
import { cancelOrder, createOrder, getErrorMessage, getOrderStatus, verifyPayment } from "@/api/payment";
import { setUser } from "@/store/slices/userSlice";

const CHECKOUT_SCRIPT = "https://checkout.razorpay.com/v1/checkout.js"
// the app's --primary (pink) as hex, razorpay's theme doesn't take oklch
const THEME_COLOR = "#ec4899"
const POLL_INTERVAL_MS = 2000
const POLL_TIMEOUT_MS = 30 * 1000

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// loads checkout.js once, only when a page that pays needs it
let scriptPromise = null
const loadRazorpay = () => {
  if (window.Razorpay) return Promise.resolve()
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script")
      script.src = CHECKOUT_SCRIPT
      script.async = true
      script.onload = () => resolve()
      script.onerror = () => {
        scriptPromise = null
        script.remove()
        reject(new Error("couldn't load razorpay, check your connection"))
      }
      document.body.appendChild(script)
    })
  }
  return scriptPromise
}

/*
  phases:
  idle      - nothing going on
  creating  - creating the order / loading checkout.js
  checkout  - razorpay's modal is open
  verifying - POST /verify after razorpay's success handler
  polling   - verify didn't reach the server, waiting for the order to settle (webhook)
  success   - premium is active, `premium` holds the refreshed user
  failed    - `error` says why, try again creates a new order
  pending   - still unsettled after 30s, the webhook will activate it later
*/
export const useRazorpayCheckout = () => {
  const dispatch = useDispatch()
  const [state, setState] = useState({ phase: "idle", plan: null })
  // the running poll, cancelled by setting .cancelled
  const pollRef = useRef(null)
  const mountedRef = useRef(true)

  const stopPolling = useCallback(() => {
    if (pollRef.current) pollRef.current.cancelled = true
    pollRef.current = null
  }, [])

  // preload the script so the modal opens right away, stop polling when leaving the page
  useEffect(() => {
    mountedRef.current = true
    loadRazorpay().catch(() => {})
    return () => {
      mountedRef.current = false
      stopPolling()
    }
  }, [stopPolling])

  const update = useCallback((next) => {
    if (mountedRef.current) setState(next)
  }, [])

  // premium is active: refresh the user (guards, navbar and socket read it from the store)
  const finishPaid = useCallback(
    async (plan) => {
      stopPolling()
      let user = null
      try {
        user = (await httpReq.get("/users/me")).data
        dispatch(setUser(user))
      } catch {
        // payment is done either way, the next page load picks the plan up
      }
      update({ phase: "success", plan, premium: user })
    },
    [dispatch, stopPolling, update]
  )

  // asks the backend about the order every 2s for up to 30s.
  // quiet: started after the modal was closed, only reacts if the order turns out paid
  const pollOrder = useCallback(
    async (orderId, plan, { quiet = false } = {}) => {
      stopPolling()
      const token = { cancelled: false }
      pollRef.current = token
      const deadline = Date.now() + POLL_TIMEOUT_MS

      while (!token.cancelled && Date.now() < deadline) {
        try {
          const { order } = await getOrderStatus(orderId)
          if (token.cancelled) return
          if (order.status === "paid") {
            if (quiet) toast.success("payment received!")
            await finishPaid(plan)
            return
          }
          if (order.status === "failed") {
            pollRef.current = null
            if (!quiet) update({ phase: "failed", plan, error: order.failureReason || "payment failed" })
            return
          }
        } catch {
          // network hiccup, keep trying until the deadline
        }
        await sleep(POLL_INTERVAL_MS)
      }

      if (!token.cancelled) {
        pollRef.current = null
        if (!quiet) update({ phase: "pending", plan })
      }
    },
    [finishPaid, stopPolling, update]
  )

  const checkout = useCallback(
    async (plan) => {
      stopPolling()
      update({ phase: "creating", plan })

      let order
      try {
        ;[, order] = await Promise.all([loadRazorpay(), createOrder(plan)])
      } catch (error) {
        toast.error(error.response ? getErrorMessage(error, "couldn't start the payment") : error.message)
        update({ phase: "idle", plan: null })
        return
      }

      update({ phase: "checkout", plan })

      const rzp = new window.Razorpay({
        key: order.keyId,
        order_id: order.orderId,
        amount: order.amount,
        currency: order.currency,
        name: "DevTinder",
        description: `${plan} premium`,
        // shown in the checkout header, razorpay wants an absolute url to a square image (256px+)
        image: `${window.location.origin}/icon-512.png`,
        prefill: order.prefill,
        theme: { color: THEME_COLOR },
        handler: async (response) => {
          update({ phase: "verifying", plan })
          try {
            await verifyPayment(response)
            await finishPaid(plan)
          } catch (error) {
            if (!error.response) {
              // the request never got an answer, the webhook still settles the order
              update({ phase: "polling", plan })
              pollOrder(order.orderId, plan)
            } else {
              update({ phase: "failed", plan, error: getErrorMessage(error, "payment verification failed") })
            }
          }
        },
        modal: {
          // closed without the success handler: delete the abandoned order. if razorpay
          // already has a payment attempt (slow upi, bank redirect) the backend keeps it,
          // so show "confirming" and poll for the webhook
          ondismiss: () => {
            update({ phase: "idle", plan: null })
            cancelOrder(order.orderId)
              .then(({ deleted }) => {
                if (deleted) return
                update({ phase: "polling", plan })
                pollOrder(order.orderId, plan)
              })
              // 404 = already settled or gone, network error = unknown: check quietly
              .catch(() => pollOrder(order.orderId, plan, { quiet: true }))
          },
        },
      })

      // a failed attempt, checkout stays open so the user can retry there
      rzp.on("payment.failed", (response) => {
        toast.error(`${response.error?.description || "payment failed"}, you can retry`, {
          toastId: "payment-attempt-failed",
        })
      })

      rzp.open()
    },
    [finishPaid, pollOrder, stopPolling, update]
  )

  const reset = useCallback(() => {
    stopPolling()
    update({ phase: "idle", plan: null })
  }, [stopPolling, update])

  return { ...state, checkout, reset }
}
