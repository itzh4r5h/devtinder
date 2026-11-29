import { getPaymentHistory, getPlans } from "@/api/payment";

// not awaited: the page renders right away and <Await> shows the skeleton
export const pricingLoader = () => ({ plansPromise: getPlans() })

export const settingsLoader = () => ({ paymentsPromise: getPaymentHistory() })

// home page pricing section. visitors are usually logged out, GET /payment/plans is public
export const homeLoader = () => ({ plansPromise: getPlans() })
