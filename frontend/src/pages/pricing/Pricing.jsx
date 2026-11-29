import { Suspense } from "react";
import { Await, useLoaderData } from "react-router";
import { useSelector } from "react-redux";
import { AlertTriangle, Crown, ShieldCheck } from "lucide-react";
import { LoadError } from "@/components/LoadError";
import { useRazorpayCheckout } from "@/hooks/useRazorpayCheckout";
import { daysUntil, formatPremiumDate, isPremium } from "@/lib/premium";
import { PlanCard, PlanCardSkeleton } from "./PlanCard";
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
        <h1 className="text-2xl font-bold sm:text-3xl md:text-4xl">
          Your premium expired on <span className="text-bg">{formatPremiumDate(user.premiumExpiresAt)}</span>
        </h1>
        <p className="text-base text-muted-foreground sm:text-lg">
          Renew to get everything back, your profile, connections and chats are right where you left them.
        </p>
      </>
    )
  }
  if (mode === "extend") {
    return (
      <>
        <h1 className="text-2xl font-bold sm:text-3xl md:text-4xl">
          Extend your <span className="text-bg">premium</span>
        </h1>
        <p className="text-base text-muted-foreground sm:text-lg">
          Your <span className="capitalize">{user.premiumPlan}</span> plan is active until{" "}
          {formatPremiumDate(user.premiumExpiresAt)}. Buying now adds the new period on top of it.
        </p>
      </>
    )
  }
  return (
    <>
      <h1 className="text-2xl font-bold sm:text-3xl md:text-4xl">
        Choose your <span className="text-bg">plan</span>
      </h1>
      <p className="text-base text-muted-foreground sm:text-lg">
        DevTinder is premium only. Pick a plan to start swiping, connecting and chatting.
      </p>
    </>
  )
}

// /pricing and /renew - the copy follows the user's plan, not the url
export const Pricing = () => {
  const { user } = useSelector((state) => state.user)
  const { plansPromise } = useLoaderData()
  const { phase, plan: selectedPlan, error, premium, checkout, reset } = useRazorpayCheckout()

  if (phase === "success") return <PaymentSuccess user={premium ?? user} />

  const mode = isPremium(user) ? "extend" : user?.premiumExpiresAt ? "renew" : "buy"
  const busy = BUSY_PHASES.includes(phase)

  return (
    <section className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center gap-6 py-6 sm:gap-8 sm:py-10">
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

      <div className="grid w-full grid-cols-1 gap-6 pt-2 md:grid-cols-2">
        <Suspense fallback={[false, true].map((featured) => <PlanCardSkeleton key={String(featured)} featured={featured} />)}>
          <Await resolve={plansPromise} errorElement={<LoadError what="the plans" className="md:col-span-2" />}>
            {(plans) =>
              plans.map((plan) => (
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
            }
          </Await>
        </Suspense>
      </div>

      <p className="flex items-center gap-2 text-center text-sm text-muted-foreground">
        <ShieldCheck className="size-4 shrink-0" />
        One-time payment, no auto-renew. Payments are secured by Razorpay.
      </p>
    </section>
  )
}
