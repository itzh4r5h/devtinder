// premium helpers, kept free of app imports so the router middlewares and httpReq can use them

// pages a logged in user can open without an active plan
export const PREMIUM_FREE_PATHS = ["/pricing", "/renew", "/settings"]

// premium means the plan's expiry is still in the future
export const isPremium = (user) =>
  Boolean(user?.premiumExpiresAt) && new Date(user.premiumExpiresAt).getTime() > Date.now()

// never paid -> pricing, had a plan that ran out -> renew
export const getPremiumPath = (user) => (user?.premiumExpiresAt ? "/renew" : "/pricing")

// 402 codes from the backend
export const premiumPathFromCode = (code) => (code === "PREMIUM_EXPIRED" ? "/renew" : "/pricing")
export const isPremiumErrorCode = (code) => code === "PREMIUM_REQUIRED" || code === "PREMIUM_EXPIRED"

// "12 Dec 2026"
export const formatPremiumDate = (date) =>
  new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })

// whole days left until `date`, 0 when it is today or already past
export const daysUntil = (date) =>
  Math.max(0, Math.ceil((new Date(date).getTime() - Date.now()) / (24 * 60 * 60 * 1000)))

// paise -> "₹3,229"
export const formatRupees = (paise) =>
  `₹${(paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`
