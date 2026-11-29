import { otpEmail } from "./otp-email.js";

export const forgotPasswordOtp = ({ name, otp, expiresInMins }) =>
  otpEmail({
    title: "Reset your DevTinder password",
    heading: "Reset your password 🔐",
    intro: `Hey ${name}, we got a request to reset your DevTinder password. Use the code below to set a new one.`,
    notice: "Never share this code with anyone. If you didn't request a password reset, you can safely ignore this email, your password won't change.",
    otp,
    expiresInMins,
  });
