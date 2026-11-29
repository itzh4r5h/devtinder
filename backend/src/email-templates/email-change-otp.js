import { otpEmail } from "./otp-email.js";

// goes to the new address, so receiving it proves the user owns that inbox
export const emailChangeOtp = ({ name, otp, expiresInMins }) =>
  otpEmail({
    title: "Confirm your new DevTinder email",
    heading: "Confirm your new email ✉️",
    intro: `Hey ${name}, use the code below to make this address the email of your DevTinder account.`,
    notice: "Never share this code with anyone. If you didn't ask to change your DevTinder email, ignore this email and nothing will change.",
    otp,
    expiresInMins,
  });
