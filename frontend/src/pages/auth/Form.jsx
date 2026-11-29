import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Flame, Mail, User } from "lucide-react";
import { PasswordInput } from "@/components/PasswordInput";
import { Button } from "@/components/ui/button";
import { Link, useNavigate } from "react-router";
import { useEffect, useMemo } from "react";
import { authFormValidator } from "@/joi-validators/authFormValidator";
import { useForm } from "react-hook-form";
import { joiResolver } from '@hookform/resolvers/joi'
import { useValidationErrorToast } from "@/hooks/useValidationErrorToast";
import { useDispatch, useSelector } from "react-redux";
import { signin, signup } from "@/store/thunks/authThunk";
import { useCountdown } from "@/hooks/useCountdown";
import { LockBanner } from "@/pages/settings/SettingsLockBanner";

export const Form = ({ activeRoute }) => {
  const schema = useMemo(() => {
    return authFormValidator(activeRoute)
  }, [activeRoute])

  const { register, handleSubmit, reset, formState: { errors } } = useForm({ resolver: joiResolver(schema), reValidateMode: 'onSubmit' })
  const dispatch = useDispatch()
  const navigate = useNavigate()
  // 5 wrong passwords lock signin for 24h, resetting the password unlocks it
  const signinLockedFor = useCountdown(useSelector((state) => state.auth.signinLockedUntil))
  const isLocked = activeRoute === "/signin" && signinLockedFor > 0

  const submitForm = async (data) => {
    switch (activeRoute) {
      case '/signup': {
        const result = await dispatch(signup(data))
        // verification link was sent, show the "check your inbox" page
        if (signup.fulfilled.match(result)) {
          navigate('/resend-verification', { state: { email: data.email } })
        }
        break;
      }
      case '/signin':
        dispatch(signin(data))
        break;
    }
  }

  useValidationErrorToast(errors)

  useEffect(() => {
    reset()
  }, [activeRoute, reset])

  return (
    <form onSubmit={handleSubmit(submitForm)}>
      <FieldGroup>
        {activeRoute === "/signup" && (
          <>
            <Field>
              <FieldLabel htmlFor="name" className="text-foreground text-base">
                Name
              </FieldLabel>
              <div className="relative">
                <User className="top-1/2 -translate-y-1/2 size-4 text-foreground absolute left-3" />
                <Input
                  {...register("name", { required: true })}
                  id="name"
                  type="text"
                  placeholder="harsh"
                  autoComplete="off"
                  className="border-white/10 border-0 border-solid pl-9 text-foreground font-medium tracking-wide lowercase"
                />
              </div>
            </Field>
          </>
        )}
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
              autoComplete="off"
              className="border-white/10 border-0 border-solid pl-9 text-foreground font-medium tracking-wide lowercase"
            />
          </div>
        </Field>
        <Field>
          <FieldLabel htmlFor="password" className="text-foreground text-base">
            Password
          </FieldLabel>
          <PasswordInput
            {...register("password", { required: true })}
            id="password"
          />
        </Field>
        {activeRoute === "/signin" && (
          <div className="flex items-center justify-between gap-4">
            <Link
              to="/resend-verification"
              className="text-secondary capitalize cursor-pointer font-medium text-sm leading-5 tracking-wide"
            >
              verify email
            </Link>
            <Link
              to="/forgot-password"
              className="text-secondary capitalize cursor-pointer font-medium text-sm leading-5 tracking-wide"
            >
              forgot password ?
            </Link>
          </div>
        )}
        {isLocked && (
          <div className="flex flex-col gap-2">
            <LockBanner secondsLeft={signinLockedFor}>
              Too many wrong passwords. Sign in is locked for
            </LockBanner>
            <Link
              to="/forgot-password"
              className="text-secondary text-sm font-medium tracking-wide self-center"
            >
              Reset your password to unlock it now
            </Link>
          </div>
        )}
        <Button
          type="submit"
          disabled={isLocked}
          variant="outline"
          size="lg"
          className={`${activeRoute === "/signup" && 'mt-2'} button-bg font-bold text-lg cursor-pointer capitalize rounded-full py-4 w-full text-foreground`}
        >
          <Flame className="size-6" /> sign
          {activeRoute === "/signin" ? " in" : " up"}
        </Button>
      </FieldGroup>
    </form>
  );
};
