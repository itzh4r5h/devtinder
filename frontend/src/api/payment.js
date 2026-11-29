import { httpReq } from "./httpReq";

// plain calls (not thunks) - payment state is local to the pricing page / billing card

export const getPlans = async () => (await httpReq.get("/payment/plans")).data.plans

export const createOrder = async (plan) => (await httpReq.post("/payment/order", { plan })).data.order

// body is razorpay's checkout success response as is
export const verifyPayment = async ({ razorpay_order_id, razorpay_payment_id, razorpay_signature }) =>
  (await httpReq.post("/payment/verify", { razorpay_order_id, razorpay_payment_id, razorpay_signature })).data

// { order: { status: created | paid | failed, failureReason, ... }, premiumPlan, premiumExpiresAt }
export const getOrderStatus = async (orderId) => (await httpReq.get(`/payment/order/${orderId}`)).data

// checkout closed without paying. { deleted: false } = razorpay has a payment attempt, keep polling
export const cancelOrder = async (orderId) => (await httpReq.delete(`/payment/order/${orderId}`)).data

export const getPaymentHistory = async () => (await httpReq.get("/payment/history")).data.payments

export const getErrorMessage = (error, fallback = "something went wrong") =>
  error?.response?.data?.message || fallback
