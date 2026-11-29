import Joi from "joi";
import { getOnlyErrorMessage } from "../utils/cleanup-helpers.js";
import { PLANS } from "../config/plans.js";

const orderId = Joi.string()
  .trim()
  .pattern(/^order_[A-Za-z0-9]{1,40}$/)
  .messages({ "string.pattern.base": "invalid order id" });

const paymentId = Joi.string()
  .trim()
  .pattern(/^pay_[A-Za-z0-9]{1,40}$/)
  .messages({ "string.pattern.base": "invalid payment id" });

// validates and returns { error, value } with the trimmed values
const run = (schema, data) => {
  const { error, value } = schema.validate(data);
  return { error: getOnlyErrorMessage(error), value };
};

export const createOrderValidator = (data) =>
  run(
    Joi.object({
      plan: Joi.string()
        .trim()
        .valid(...Object.keys(PLANS))
        .required()
        .messages({ "any.only": "plan must be monthly or yearly" }),
    }),
    data,
  );

export const verifyPaymentValidator = (data) =>
  run(
    Joi.object({
      razorpay_order_id: orderId.required().label("order id"),
      razorpay_payment_id: paymentId.required().label("payment id"),
      razorpay_signature: Joi.string().trim().hex().length(64).required().label("signature"),
    }),
    data,
  );

export const orderIdValidator = (data) =>
  run(Joi.object({ orderId: orderId.required().label("order id") }), data);
