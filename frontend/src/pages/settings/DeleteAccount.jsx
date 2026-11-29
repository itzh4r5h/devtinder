import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { joiResolver } from "@hookform/resolvers/joi";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Field, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { PasswordInput } from "@/components/PasswordInput";
import { Crown, Heart, MessageSquare, Trash, TriangleAlert, UserRound, Users } from "lucide-react";
import { deleteAccountFormValidator } from "@/joi-validators/authFormValidator";
import { useValidationErrorToast } from "@/hooks/useValidationErrorToast";
import { formatPremiumDate, isPremium } from "@/lib/premium";
import { deleteAccount } from "@/store/thunks/settingsThunk";
import { useSettingsLock } from "@/hooks/useSettingsLock";
import { SettingsLockBanner } from "./SettingsLockBanner";

const DELETED_ITEMS = [
  { Icon: UserRound, label: "Your profile, photo and details" },
  { Icon: Users, label: "All your connections" },
  { Icon: Heart, label: "Sent and received requests" },
  { Icon: MessageSquare, label: "Your entire chat history" },
]

// confirm with the password, the account is gone right after
const DeleteAccountDialog = ({ open, onOpenChange, lockedFor }) => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { user } = useSelector((state) => state.user)
  const [deleting, setDeleting] = useState(false)
  const hasActivePlan = isPremium(user)

  const schema = useMemo(() => deleteAccountFormValidator(), [])
  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    resolver: joiResolver(schema),
    reValidateMode: "onSubmit",
    defaultValues: { password: "" },
  })
  useValidationErrorToast(errors)

  const submitForm = async ({ password }) => {
    setDeleting(true)
    const result = await dispatch(deleteAccount(password))
    setDeleting(false)
    if (deleteAccount.fulfilled.match(result)) {
      onOpenChange(false)
      navigate("/", { replace: true })
    }
  }

  const changeOpen = (next) => {
    if (deleting) return
    if (!next) reset({ password: "" })
    onOpenChange(next)
  }

  return (
    <AlertDialog open={open} onOpenChange={changeOpen}>
      <AlertDialogContent>
        <form onSubmit={handleSubmit(submitForm)} className="flex flex-col gap-4">
          <AlertDialogHeader>
            <AlertDialogMedia className="bg-destructive/15 text-destructive">
              <Trash />
            </AlertDialogMedia>
            <AlertDialogTitle className="text-lg">Delete your account?</AlertDialogTitle>
            <AlertDialogDescription>
              Your profile, connections, requests and chats are deleted for good. This can't be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {hasActivePlan && (
            <p className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-300">
              <Crown className="mt-0.5 size-4 shrink-0" />
              <span>
                Your <span className="capitalize">{user.premiumPlan}</span> premium (active until{" "}
                {formatPremiumDate(user.premiumExpiresAt)}) is not refunded.
              </span>
            </p>
          )}

          <Field>
            <FieldLabel htmlFor="delete_password" className="text-foreground text-base">
              Enter your password to confirm
            </FieldLabel>
            <PasswordInput {...register("password")} id="delete_password" autoComplete="current-password" />
          </Field>

          <SettingsLockBanner secondsLeft={lockedFor} />

          <AlertDialogFooter>
            <AlertDialogCancel
              type="button"
              disabled={deleting}
              className="cursor-pointer border-white/10 bg-transparent hover:bg-white/5 dark:bg-transparent dark:hover:bg-white/5"
            >
              cancel
            </AlertDialogCancel>
            <Button
              type="submit"
              disabled={deleting || lockedFor > 0}
              className="cursor-pointer bg-red-600 font-bold text-foreground hover:bg-red-600/80"
            >
              {deleting && <Spinner />}
              {deleting ? "deleting..." : "delete forever"}
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export const DeleteAccount = () => {
  const [open, setOpen] = useState(false)
  const lockedFor = useSettingsLock()

  return (
    <Card className="card border border-red-500/50 text-foreground rounded-3xl p-4 sm:p-5 flex-1 md:col-span-2 lg:col-span-1">
      <CardHeader>
        <h1 className="text-2xl text-center tracking-wider font-semibold capitalize text-red-500">
          Delete Account
        </h1>
      </CardHeader>
      <CardContent className="p-0 flex flex-1 flex-col gap-4 text-muted-foreground">
        <p className="text-base">
          Leaving DevTinder? Deleting your account permanently removes:
        </p>
        <ul className="flex flex-col gap-2.5 text-foreground">
          {DELETED_ITEMS.map(({ Icon, label }) => (
            <li key={label} className="flex items-center gap-3">
              <Icon className="size-4 shrink-0 text-red-500" />
              <span>{label}</span>
            </li>
          ))}
        </ul>
        <p className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          This can't be undone, and deleted data can't be recovered later.
        </p>

        <Separator className="mt-auto" />

        <SettingsLockBanner secondsLeft={lockedFor} />

        <Button
          onClick={() => setOpen(true)}
          disabled={lockedFor > 0}
          variant="destructive"
          size="lg"
          className="font-bold text-lg cursor-pointer capitalize rounded-full py-4 w-full text-foreground"
        >
          <Trash className="size-5" /> delete account
        </Button>

        <DeleteAccountDialog open={open} onOpenChange={setOpen} lockedFor={lockedFor} />
      </CardContent>
    </Card>
  );
};
