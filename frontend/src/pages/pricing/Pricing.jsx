import { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { AlertTriangle, Crown, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getErrorMessage, getPlans } from "@/api/payment";
import { useRazorpayCheckout } from "@/hooks/useRazorpayCheckout";
import { daysUntil, formatPremiumDate, isPremium } from "@/lib/premium";
import { PlanCard } from "./PlanCard";
import { ConfirmingPayment, PaymentFailed, PaymentPending, PaymentSuccess } from "./PaymentStatus";

const BUSY_PHASES = ["creating", "checkout", "verifying", "polling"]

const DeletionBanner = ({ date, action }) => {
  const days = daysUntil(date)
  return (
    <div className="flex w-full items-start gap-3 rounded-2xl border border-red-500/40 bg-red-500/10 p-4 text-left">
      <AlertTriangle className="mt-0.5 size-5 shrink-0 text-red-500" />
      <p>
        Your account will be deleted on <span className="font-semibold">{formatPremiumDate(date)}</span>{" "}
        <span className="text-red-400">({days === 0 ? "today" : `in ${days} ${days === 1 ? "day" : "days"}`})</span>{" "}
        unless you {action}.
      </p>
    </div>
  )
}

const Heading = ({ mode, user }) => {
  if (mode === "renew") {
    return (
      <>
        <h1 className="text-3xl font-bold md:text-4xl">
          Your premium expired on <span className="text-bg">{formatPremiumDate(user.premiumExpiresAt)}</span>
        </h1>
        <p className="text-lg text-muted-foreground">
          Renew to get everything back, your profile, connections and chats are right where you left them.
        </p>
      </>
    )
  }
  if (mode === "extend") {
    return (
      <>
        <h1 className="text-3xl font-bold md:text-4xl">
          Extend your <span className="text-bg">premium</span>
        </h1>
        <p className="text-lg text-muted-foreground">
          Your <span className="capitalize">{user.premiumPlan}</span> plan is active until{" "}
          {formatPremiumDate(user.premiumExpiresAt)}. Buying now adds the new period on top of it.
        </p>
      </>
    )
  }
  return (
    <>
      <h1 className="text-3xl font-bold md:text-4xl">
        Choose your <span className="text-bg">plan</span>
      </h1>
      <p className="text-lg text-muted-foreground">
        DevTinder is premium only. Pick a plan to start swiping, connecting and chatting.
      </p>
    </>
  )
}

// /pricing and /renew - the copy follows the user's plan, not the url
export const Pricing = () => {
  const { user } = useSelector((state) => state.user)
  const [plans, setPlans] = useState(null)
  const [plansError, setPlansError] = useState(null)
  const { phase, plan: selectedPlan, error, premium, checkout, reset } = useRazorpayCheckout()

  const loadPlans = useCallback(() => {
    getPlans()
      .then((list) => {
        setPlans(list)
        setPlansError(null)
      })
      .catch((err) => setPlansError(getErrorMessage(err, "couldn't load the plans")))
  }, [])

  useEffect(() => {
    loadPlans()
  }, [loadPlans])

  if (phase === "success") return <PaymentSuccess user={premium ?? user} />

  const mode = isPremium(user) ? "extend" : user?.premiumExpiresAt ? "renew" : "buy"
  const busy = BUSY_PHASES.includes(phase)

  return (
    <section className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center gap-8 py-10">
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="flex size-12 items-center justify-center rounded-xl border border-white/10 bg-neutral-800">
          <Crown className="size-6 active-icon" />
        </div>
        <Heading mode={mode} user={user} />
      </div>

      {mode !== "extend" && user?.scheduledDeletionAt && (
        <DeletionBanner date={user.scheduledDeletionAt} action={mode === "renew" ? "renew" : "buy a plan"} />
      )}

      {phase === "polling" && <ConfirmingPayment />}
      {phase === "failed" && <PaymentFailed error={error} onRetry={() => checkout(selectedPlan)} onDismiss={reset} />}
      {phase === "pending" && <PaymentPending onDismiss={reset} />}

      {plansError ? (
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <p>{plansError}</p>
          <Button variant="outline" onClick={loadPlans} className="cursor-pointer border-white/10">
            try again
          </Button>
        </div>
      ) : (
        <div className="grid w-full grid-cols-1 gap-6 pt-2 md:grid-cols-2">
          {plans
            ? plans.map((plan) => (
                <PlanCard
                  key={plan.id}
                  plan={plan}
                  featured={plan.id === "yearly"}
                  mode={mode}
                  loading={busy && selectedPlan === plan.id}
                  disabled={busy}
                  onSelect={checkout}
                />
              ))
            : [0, 1].map((i) => <Skeleton key={i} className="h-[440px] rounded-3xl" />)}
        </div>
      )}

      <p className="flex items-center gap-2 text-center text-sm text-muted-foreground">
        <ShieldCheck className="size-4 shrink-0" />
        One-time payment, no auto-renew. Payments are secured by Razorpay.
      </p>
    </section>
  )
}
