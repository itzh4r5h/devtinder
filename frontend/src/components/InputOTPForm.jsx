import { RefreshCwIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { REGEXP_ONLY_DIGITS_AND_CHARS } from "input-otp";

const slotClass = "data-[active=true]:ring-secondary uppercase"
const groupClass =
  "*:data-[slot=input-otp-slot]:h-10 *:data-[slot=input-otp-slot]:w-full *:data-[slot=input-otp-slot]:text-xl flex-1"

// a 6 character, case insensitive otp with a resend button, used by change email and
// forgot password. controlled, the parent owns the value and the submit button.
// email: shows "enter the code we sent to x" above it, leave it out when the page already says so
export const InputOTPForm = ({
  id = "otp-verification",
  label = "Verification code",
  email,
  value,
  onChange,
  onBlur,
  onResend,
  resendIn = 0,
  resending = false,
}) => {
  return (
    <div className="text-foreground flex flex-col gap-4">
      {email && (
        <p className="text-foreground text-base">
          Enter the verification code we sent to{" "}
          <span className="font-medium break-all lowercase">{email}</span>
        </p>
      )}

      <Field>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <FieldLabel htmlFor={id} className="text-foreground text-base">
            {label}
          </FieldLabel>
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={onResend}
            disabled={resending || resendIn > 0}
            className="active-bar font-bold text-sm cursor-pointer capitalize rounded-full py-4 text-foreground tabular-nums"
          >
            <RefreshCwIcon className="size-4" />
            {resending ? "sending..." : resendIn > 0 ? `resend in ${resendIn}s` : "resend code"}
          </Button>
        </div>
        <InputOTP
          id={id}
          maxLength={6}
          pattern={REGEXP_ONLY_DIGITS_AND_CHARS}
          value={value}
          // the code is case insensitive, show it the way it looks in the email
          onChange={(next) => onChange(next.toUpperCase())}
          onBlur={onBlur}
          containerClassName="w-full"
        >
          <InputOTPGroup className={groupClass}>
            <InputOTPSlot index={0} className={slotClass} />
            <InputOTPSlot index={1} className={slotClass} />
            <InputOTPSlot index={2} className={slotClass} />
          </InputOTPGroup>
          <InputOTPSeparator className="flex items-center mx-1 text-input" />
          <InputOTPGroup className={groupClass}>
            <InputOTPSlot index={3} className={slotClass} />
            <InputOTPSlot index={4} className={slotClass} />
            <InputOTPSlot index={5} className={slotClass} />
          </InputOTPGroup>
        </InputOTP>
      </Field>
    </div>
  )
}
