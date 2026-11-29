import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ArrowLeft, KeyRound, Mail, Send, ShieldCheck } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { Controller, useForm } from "react-hook-form";
import { joiResolver } from "@hookform/resolvers/joi";
import { useDispatch, useSelector } from "react-redux";
import { emailFormValidator, resetPasswordFormValidator } from "@/joi-validators/authFormValidator";
import { useValidationErrorToast } from "@/hooks/useValidationErrorToast";
import { useCountdown } from "@/hooks/useCountdown";
import { resetPassword, sendForgotPasswordOtp } from "@/store/thunks/authThunk";
import { clearResetEmail } from "@/store/slices/authSlice";
import { PasswordInput } from "@/components/PasswordInput";
import { InputOTPForm } from "@/components/InputOTPForm";
import { AuthCardLayout } from "./AuthCardLayout";

const buttonClass =
  "button-bg font-bold text-lg cursor-pointer capitalize rounded-full py-4 w-full text-foreground tabular-nums";
const linkClass =
  "text-secondary capitalize cursor-pointer font-medium text-sm leading-5 tracking-wide flex items-center gap-1";

// step 1: ask for the email and send the otp
const EmailStep = ({ secondsLeft }) => {
  const dispatch = useDispatch();
  const [isSending, setIsSending] = useState(false);

  const schema = useMemo(() => emailFormValidator(), []);
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: joiResolver(schema),
    reValidateMode: "onSubmit",
  });

  useValidationErrorToast(errors);

  // on success the slice stores the email, which switches the page to the otp step
  const submitForm = async ({ email }) => {
    setIsSending(true);
    await dispatch(sendForgotPasswordOtp(email.trim().toLowerCase()));
    setIsSending(false);
  };

  return (
    <form onSubmit={handleSubmit(submitForm)}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="email" className="text-foreground text-base">
            Email
          </FieldLabel>
          <div className="relative">
            <Mail className="top-1/2 -translate-y-1/2 size-4 text-foreground absolute left-3" />
            <Input
              {...register("email", { required: true })}
              id="email"
              type="email"
              placeholder="harsh@gmail.com"
              autoComplete="email"
              className="border-white/10 border-0 border-solid pl-9 text-foreground font-medium tracking-wide lowercase"
            />
          </div>
        </Field>

        <Button
          type="submit"
          variant="outline"
          size="lg"
          disabled={isSending || secondsLeft > 0}
          className={buttonClass}
        >
          <Send className="size-5" />
          {isSending ? "sending..." : secondsLeft > 0 ? `send code in ${secondsLeft}s` : "send code"}
        </Button>

        <Link to="/signin" className={`${linkClass} self-center`}>
          <ArrowLeft className="size-4" /> back to sign in
        </Link>
      </FieldGroup>
    </form>
  );
};

// step 2: enter the otp from the email and the new password
const ResetStep = ({ email, secondsLeft }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [isResetting, setIsResetting] = useState(false);
  const [isResending, setIsResending] = useState(false);

  const schema = useMemo(() => resetPasswordFormValidator(), []);
  const { register, control, handleSubmit, formState: { errors } } = useForm({
    resolver: joiResolver(schema),
    reValidateMode: "onSubmit",
    defaultValues: { otp: "", password: "", confirmPassword: "" },
  });

  useValidationErrorToast(errors);

  const submitForm = async ({ otp, password }) => {
    setIsResetting(true);
    const result = await dispatch(resetPassword({ email, otp, password }));
    setIsResetting(false);

    if (resetPassword.fulfilled.match(result)) {
      navigate("/signin");
    }
  };

  const resendCode = async () => {
    setIsResending(true);
    await dispatch(sendForgotPasswordOtp(email));
    setIsResending(false);
  };

  return (
    <form onSubmit={handleSubmit(submitForm)}>
      <FieldGroup>
        <Controller
          name="otp"
          control={control}
          render={({ field }) => (
            <InputOTPForm
              id="otp"
              label="Reset code"
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              onResend={resendCode}
              resendIn={secondsLeft}
              resending={isResending}
            />
          )}
        />

        <Field>
          <FieldLabel htmlFor="password" className="text-foreground text-base">
            New Password
          </FieldLabel>
          <PasswordInput {...register("password")} id="password" autoComplete="new-password" />
        </Field>

        <Field>
          <FieldLabel htmlFor="confirmPassword" className="text-foreground text-base">
            Confirm New Password
          </FieldLabel>
          <PasswordInput {...register("confirmPassword")} id="confirmPassword" autoComplete="new-password" />
        </Field>

        <Button type="submit" variant="outline" size="lg" disabled={isResetting} className={buttonClass}>
          <ShieldCheck className="size-5" />
          {isResetting ? "resetting..." : "reset password"}
        </Button>

        <div className="flex justify-between flex-wrap gap-2">
          <Link to="/signin" className={linkClass}>
            <ArrowLeft className="size-4" /> back to sign in
          </Link>
          <button type="button" onClick={() => dispatch(clearResetEmail())} className={linkClass}>
            use a different email
          </button>
        </div>
      </FieldGroup>
    </form>
  );
};

export const ForgotPassword = () => {
  const { resetEmail, resetOtpAvailableAt } = useSelector((state) => state.auth);
  const secondsLeft = useCountdown(resetOtpAvailableAt);

  return (
    <AuthCardLayout
      // the left hero is shorter on this page, so nudge these icons off the text
      iconPositions={{
        atom: "top-[12%] left-[30%]",
        terminal: "bottom-[3%] left-[24%]",
      }}
      Icon={resetEmail ? ShieldCheck : KeyRound}
      title={resetEmail ? "Enter your reset code 🔐" : "Forgot your password?"}
      description={
        resetEmail ? (
          <span className="flex flex-col items-center">
            <span>We sent a 6 character code to</span>
            <span className="text-foreground font-medium break-all">{resetEmail}</span>
            <span>It expires in 10 minutes.</span>
          </span>
        ) : (
          "Enter your email and we'll send you a code to reset your password."
        )
      }
    >
      {resetEmail ? (
        <ResetStep email={resetEmail} secondsLeft={secondsLeft} />
      ) : (
        <EmailStep secondsLeft={secondsLeft} />
      )}
    </AuthCardLayout>
  );
};
