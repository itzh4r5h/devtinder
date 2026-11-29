import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { joiResolver } from "@hookform/resolvers/joi";
import { useDispatch } from "react-redux";
import { Save } from "lucide-react";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { PasswordInput } from "@/components/PasswordInput";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { changePasswordFormValidator } from "@/joi-validators/authFormValidator";
import { useValidationErrorToast } from "@/hooks/useValidationErrorToast";
import { changePassword } from "@/store/thunks/settingsThunk";
import { useSettingsLock } from "@/hooks/useSettingsLock";
import { SettingsLockBanner } from "./SettingsLockBanner";

const EMPTY = { currentPassword: "", newPassword: "", confirmPassword: "" }

export const UpdatePassword = () => {
  const dispatch = useDispatch()
  const [saving, setSaving] = useState(false)
  const lockedFor = useSettingsLock()

  const schema = useMemo(() => changePasswordFormValidator(), [])
  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    resolver: joiResolver(schema),
    reValidateMode: "onSubmit",
    defaultValues: EMPTY,
  })
  useValidationErrorToast(errors)

  // this tab stays logged in (new cookie), every other session is logged out
  const submitForm = async ({ currentPassword, newPassword }) => {
    setSaving(true)
    const result = await dispatch(changePassword({ currentPassword, newPassword }))
    setSaving(false)
    if (changePassword.fulfilled.match(result)) reset(EMPTY)
  }

  return (
    <Card className="card border border-white/10 text-foreground rounded-3xl p-4 sm:p-5 flex-1">
      <CardHeader>
        <h1 className="text-2xl text-center tracking-wider font-semibold capitalize">
          Change Password
        </h1>
      </CardHeader>
      <CardContent className="p-0 flex flex-1 flex-col">
        <form onSubmit={handleSubmit(submitForm)} className="flex flex-1 flex-col">
          <FieldGroup className="flex-1">
            <Field>
              <FieldLabel htmlFor="current_password" className="text-foreground text-base">
                Current Password
              </FieldLabel>
              <PasswordInput {...register("currentPassword")} id="current_password" autoComplete="current-password" />
            </Field>
            <Field>
              <FieldLabel htmlFor="new_password" className="text-foreground text-base">
                New Password
              </FieldLabel>
              <PasswordInput {...register("newPassword")} id="new_password" autoComplete="new-password" />
            </Field>
            <Field>
              <FieldLabel htmlFor="confirm_new_password" className="text-foreground text-base">
                Confirm New Password
              </FieldLabel>
              <PasswordInput {...register("confirmPassword")} id="confirm_new_password" autoComplete="new-password" />
            </Field>

            <p className="text-sm text-muted-foreground">
              You'll stay signed in here, other devices will be signed out.
            </p>

            <div className="mt-auto flex flex-col gap-3">
              <SettingsLockBanner secondsLeft={lockedFor} />
              <Button
                type="submit"
                variant="outline"
                size="lg"
                disabled={saving || lockedFor > 0}
                className="button-bg font-bold text-lg cursor-pointer capitalize rounded-full py-4 w-full text-foreground"
              >
                {saving ? <Spinner className="size-5" /> : <Save className="size-5" />}
                {saving ? "updating..." : "update"}
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
