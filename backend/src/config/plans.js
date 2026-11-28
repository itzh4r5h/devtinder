// server side source of truth for prices - the client only ever sends the plan id
// amounts are in paise
const MONTHLY_PRICE = 29900;
const YEARLY_DISCOUNT_PERCENT = 10;
const YEARLY_ORIGINAL = MONTHLY_PRICE * 12;
// 10% off 3588 is 3229.20, rounded down to a whole rupee
const YEARLY_PRICE = Math.floor((YEARLY_ORIGINAL * (100 - YEARLY_DISCOUNT_PERCENT)) / 100 / 100) * 100;

export const PLANS = {
  monthly: {
    id: "monthly",
    name: "Monthly",
    months: 1,
    amount: MONTHLY_PRICE,
    originalAmount: MONTHLY_PRICE,
    discountPercent: 0,
  },
  yearly: {
    id: "yearly",
    name: "Yearly",
    months: 12,
    amount: YEARLY_PRICE,
    originalAmount: YEARLY_ORIGINAL,
    discountPercent: YEARLY_DISCOUNT_PERCENT,
  },
};

export const CURRENCY = "INR";

// how long an unpaid account lives after verifying, and an expired one after expiry
export const UNPAID_GRACE_DAYS = 7;
export const EXPIRED_GRACE_MONTHS = 6;
