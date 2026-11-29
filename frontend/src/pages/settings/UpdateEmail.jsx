import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { joiResolver } from "@hookform/resolvers/joi";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { Mail, Send, ShieldCheck, X } from "lucide-react";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { PasswordInput } from "@/components/PasswordInput";
import { InputOTPForm } from "@/components/InputOTPForm";
import { changeEmailFormValidator, otpFormValidator } from "@/joi-validators/authFormValidator";
import { useValidationErrorToast } from "@/hooks/useValidationErrorToast";
import { useCountdown } from "@/hooks/useCountdown";
import {
  cancelEmailChange,
  requestEmailChange,
  resendEmailChange,
  verifyEmailChange,
} from "@/store/thunks/settingsThunk";
import { useSettingsLock } from "@/hooks/useSettingsLock";
import { SettingsLockBanner } from "./SettingsLockBanner";

const buttonClass =
  "button-bg font-bold text-lg cursor-pointer capitalize rounded-full py-4 w-full text-foreground"

const CurrentEmail = ({ email }) => (
  <Field>
    <FieldLabel className="text-foreground text-base">Email</FieldLabel>
    <div className="flex min-w-0 items-center gap-2">
      <Mail className="size-5 shrink-0 text-foreground" />
      <span className="truncate text-foreground font-medium tracking-wider lowercase text-lg">{email}</span>
    </div>
  </Field>
)

// step 1: new address + password, sends the code to the new address
const RequestStep = () => {
  const dispatch = useDispatch()
  const [sending, setSending] = useState(false)
  const lockedFor = useSettingsLock()
  const cooldown = useCountdown(useSelector((state) => state.auth.emailOtpAvailableAt))

  const schema = useMemo(() => changeEmailFormValidator(), [])
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: joiResolver(schema),
    reValidateMode: "onSubmit",
    defaultValues: { newEmail: "", password: "" },
  })
  useValidationErrorToast(errors)

  // on success the user gets emailChangeInProgress, which switches the card to the code step
  const submitForm = async ({ newEmail, password }) => {
    setSending(true)
    await dispatch(requestEmailChange({ newEmail: newEmail.trim().toLowerCase(), password }))
    setSending(false)
  }

  return (
    <form onSubmit={handleSubmit(submitForm)} className="flex flex-1 flex-col">
      <FieldGroup className="flex-1">
        <Field>
          <FieldLabel htmlFor="new_email" className="text-foreground text-base">
            New Email
          </FieldLabel>
          <div className="relative">
            <Mail className="top-1/2 -translate-y-1/2 size-4 text-foreground absolute left-3" />
            <Input
              {...register("newEmail")}
              id="new_email"
              type="email"
              placeholder="harshnew@gmail.com"
              autoComplete="email"
              className="border-white/10 border-0 border-solid pl-9 text-foreground font-medium tracking-wide lowercase"
            />
          </div>
        </Field>
        <Field>
          <FieldLabel htmlFor="email_password" className="text-foreground text-base">
            Password
          </FieldLabel>
          <PasswordInput {...register("password")} id="email_password" autoComplete="current-password" />
        </Field>

        <div className="mt-auto flex flex-col gap-3">
          <SettingsLockBanner secondsLeft={lockedFor} />
          <Button
            type="submit"
            variant="outline"
            size="lg"
            disabled={sending || lockedFor > 0 || cooldown > 0}
            className={`${buttonClass} tabular-nums`}
          >
            {sending ? <Spinner className="size-5" /> : <Send className="size-5" />}
            {sending ? "sending..." : cooldown > 0 ? `send code in ${cooldown}s` : "send code"}
          </Button>
        </div>
      </FieldGroup>
    </form>
  )
}

// step 2: the code sent to the pending address. survives a refresh (from /users/me)
const VerifyStep = ({ pendingEmail }) => {
  const dispatch = useDispatch()
  const [otp, setOtp] = useState("")
  const [busy, setBusy] = useState(null) // "verify" | "resend" | "cancel"
  const resendIn = useCountdown(useSelector((state) => state.auth.emailOtpAvailableAt))

  const run = async (action, thunk) => {
    setBusy(action)
    const result = await dispatch(thunk)
    setBusy(null)
    return result
  }

  const verify = async (e) => {
    e.preventDefault()
    const { error } = otpFormValidator().validate({ otp })
    if (error) {
      toast.error(error.message.replaceAll('"', ""))
      return
    }
    const result = await run("verify", verifyEmailChange(otp))
    // wrong or expired code: start over, resend is right there
    if (verifyEmailChange.rejected.match(result)) setOtp("")
  }

  const resend = async () => {
    const result = await run("resend", resendEmailChange())
    if (resendEmailChange.fulfilled.match(result)) setOtp("")
  }

  return (
    <form onSubmit={verify} className="flex flex-1 flex-col">
      <FieldGroup className="flex-1">
        <InputOTPForm
          id="email_otp"
          email={pendingEmail}
          value={otp}
          onChange={setOtp}
          onResend={resend}
          resendIn={resendIn}
          resending={busy === "resend"}
        />

        <div className="mt-auto grid grid-cols-[auto_1fr] gap-3">
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => run("cancel", cancelEmailChange())}
            disabled={busy !== null}
            className="cursor-pointer rounded-full border-white/10 bg-transparent py-4 text-lg capitalize text-foreground hover:bg-white/5"
          >
            {busy === "cancel" ? <Spinner className="size-5" /> : <X className="size-5" />}
            cancel
          </Button>
          <Button type="submit" variant="outline" size="lg" disabled={busy !== null} className={buttonClass}>
            {busy === "verify" ? <Spinner className="size-5" /> : <ShieldCheck className="size-5" />}
            {busy === "verify" ? "verifying..." : "verify"}
          </Button>
        </div>
      </FieldGroup>
    </form>
  )
}

export const UpdateEmail = () => {
  const { user } = useSelector((state) => state.user)
  const inProgress = Boolean(user?.emailChangeInProgress && user?.pendingEmail)

  return (
    <Card className="card border border-white/10 text-foreground rounded-3xl p-4 sm:p-5 flex-1">
      <CardHeader>
        <h1 className="text-2xl text-center tracking-wider font-semibold capitalize">
          Change Email
        </h1>
      </CardHeader>
      <CardContent className="p-0 flex flex-1 flex-col gap-5">
        <CurrentEmail email={user?.email} />
        {inProgress ? <VerifyStep pendingEmail={user.pendingEmail} /> : <RequestStep />}
      </CardContent>
    </Card>
  )
}
