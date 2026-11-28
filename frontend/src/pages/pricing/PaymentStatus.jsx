import { useNavigate } from "react-router";
import { AlertCircle, Clock, PartyPopper, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { formatPremiumDate } from "@/lib/premium";

const Panel = ({ className = "", children }) => (
  <div className={`card flex w-full flex-col items-center gap-3 rounded-2xl border p-5 text-center ${className}`}>
    {children}
  </div>
)

// verify didn't reach the server, waiting for the webhook to settle the order
export const ConfirmingPayment = () => (
  <Panel className="border-white/10">
    <Spinner className="size-7 text-secondary" />
    <p className="text-lg">Confirming your payment with Razorpay...</p>
    <p className="text-sm text-muted-foreground">Please don't close this page.</p>
  </Panel>
)

export const PaymentFailed = ({ error, onRetry, onDismiss }) => (
  <Panel className="border-red-500/40">
    <AlertCircle className="size-8 text-red-500" />
    <p className="text-lg">Payment failed</p>
    <p className="text-muted-foreground">{error}</p>
    <div className="flex gap-3">
      <Button variant="ghost" onClick={onDismiss} className="cursor-pointer hover:bg-white/5">
        choose another plan
      </Button>
      <Button onClick={onRetry} className="button-bg cursor-pointer rounded-full px-5 font-bold text-foreground">
        <RotateCw /> Try again
      </Button>
    </div>
  </Panel>
)

export const PaymentPending = ({ onDismiss }) => (
  <Panel className="border-amber-500/40">
    <Clock className="size-8 text-amber-400" />
    <p className="text-lg">Payment pending</p>
    <p className="text-muted-foreground">
      We'll activate your premium as soon as Razorpay confirms it. You can safely leave this page, if money was
      deducted it isn't lost.
    </p>
    <Button variant="ghost" onClick={onDismiss} className="cursor-pointer hover:bg-white/5">
      ok
    </Button>
  </Panel>
)

// shown instead of the plans once premium is active
export const PaymentSuccess = ({ user }) => {
  const navigate = useNavigate()
  const needsProfile = !user?.isProfileCompleted

  return (
    <section className="flex flex-1 items-center justify-center py-10">
      <div className="card flex w-full max-w-md flex-col items-center gap-4 rounded-3xl border border-white/10 p-8 text-center">
        <div className="button-bg flex size-16 items-center justify-center rounded-full">
          <PartyPopper className="size-8 text-foreground" />
        </div>
        <h1 className="text-3xl font-bold">
          You're <span className="text-bg">premium</span> 🎉
        </h1>
        {user?.premiumExpiresAt && (
          <p className="text-lg text-muted-foreground">
            Your <span className="capitalize text-foreground">{user.premiumPlan}</span> plan is active until{" "}
            <span className="text-foreground">{formatPremiumDate(user.premiumExpiresAt)}</span>.
          </p>
        )}
        <Button
          size="lg"
          onClick={() => navigate(needsProfile ? "/profile" : "/feed", { replace: true })}
          className="button-bg h-12 w-full cursor-pointer rounded-full text-lg font-bold text-foreground"
        >
          {needsProfile ? "Complete your profile" : "Start swiping"}
        </Button>
      </div>
    </section>
  )
}
