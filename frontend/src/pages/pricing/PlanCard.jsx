import { Link } from "react-router";
import { Check, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Skeleton } from "@/components/ui/skeleton";
import { formatRupees } from "@/lib/premium";
import { cn } from "@/lib/utils";

const FEATURES = [
  "Swipe through developers on the feed",
  "Send and accept connection requests",
  "Real-time chat with your connections",
  "See who's online and typing",
]

const periodLabel = (months) => (months === 12 ? "year" : months === 1 ? "month" : `${months} months`)

const ctaLabel = (plan, mode) => {
  if (mode === "renew") return `Renew ${plan.name.toLowerCase()}`
  if (mode === "extend") return `Add ${plan.months === 12 ? "1 year" : periodLabel(plan.months)}`
  return `Get ${plan.name.toLowerCase()}`
}

const ctaClass = (featured) =>
  cn(
    "h-12 w-full cursor-pointer rounded-full text-lg font-bold text-foreground capitalize",
    featured ? "button-bg" : "border border-white/20 bg-white/5 hover:bg-white/10"
  )

// `to` turns the button into a link (home page preview), otherwise onSelect starts checkout
export const PlanCard = ({ plan, featured, mode, loading, disabled, onSelect, to, ctaLabel: label }) => {
  // whole rupees, in paise like the other amounts
  const perMonth = plan.months > 1 ? Math.round(plan.amount / plan.months / 100) * 100 : null
  const hasDiscount = plan.originalAmount > plan.amount

  return (
    // featured plan gets the app's gradient as a 1.5px border
    <div className={cn("relative rounded-3xl p-[1.5px]", featured ? "button-bg" : "bg-white/10")}>
      {featured && (
        <Badge className="button-bg absolute -top-3 left-1/2 z-10 h-6 -translate-x-1/2 px-3 text-sm font-bold text-foreground">
          <Sparkles /> Best value
        </Badge>
      )}

      <div className="flex h-full flex-col gap-6 rounded-[calc(1.5rem-1.5px)] bg-neutral-900/95 p-5 text-foreground sm:p-6 md:p-8">
        <div className="flex flex-col gap-1">
          <h2 className="text-2xl font-semibold capitalize tracking-wide">{plan.name}</h2>
          <p className="text-muted-foreground">
            {plan.months} {plan.months === 1 ? "month" : "months"} of premium
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-end gap-2">
            <span className="text-bg text-4xl leading-none sm:text-5xl">{formatRupees(plan.amount)}</span>
            <span className="pb-1 text-muted-foreground">/ {periodLabel(plan.months)}</span>
          </div>

          <div className="flex min-h-6 flex-wrap items-center gap-2 text-sm">
            {hasDiscount && (
              <span className="text-muted-foreground line-through">{formatRupees(plan.originalAmount)}</span>
            )}
            {plan.discountPercent > 0 && (
              <Badge className="border-green-500/40 bg-green-500/15 text-green-400">{plan.discountPercent}% off</Badge>
            )}
            {perMonth && <span className="text-muted-foreground">≈ {formatRupees(perMonth)}/month</span>}
          </div>
        </div>

        <ul className="flex flex-1 flex-col gap-3">
          {FEATURES.map((feature) => (
            <li key={feature} className="flex items-start gap-2">
              <Check className="mt-0.5 size-5 shrink-0 text-secondary" />
              <span>{feature}</span>
            </li>
          ))}
        </ul>

        {to ? (
          <Link to={to} className={cn(buttonVariants({ size: "lg" }), ctaClass(featured))}>
            {label ?? ctaLabel(plan, mode)}
          </Link>
        ) : (
          <Button size="lg" onClick={() => onSelect(plan.id)} disabled={disabled} className={ctaClass(featured)}>
            {loading && <Spinner className="size-5" />}
            {label ?? ctaLabel(plan, mode)}
          </Button>
        )}
      </div>
    </div>
  )
}

// mirrors PlanCard while the plans load
export const PlanCardSkeleton = ({ featured }) => (
  <div className={cn("relative rounded-3xl p-[1.5px]", featured ? "bg-white/15" : "bg-white/10")}>
    <div className="flex h-full flex-col gap-6 rounded-[calc(1.5rem-1.5px)] bg-neutral-900/95 p-5 sm:p-6 md:p-8">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-7 w-28" />
        <Skeleton className="h-4 w-36" />
      </div>
      <div className="flex flex-col gap-3">
        <Skeleton className="h-10 w-40 sm:h-12" />
        <Skeleton className="h-5 w-44" />
      </div>
      <div className="flex flex-1 flex-col gap-3">
        {FEATURES.map((feature) => (
          <div key={feature} className="flex items-center gap-2">
            <Skeleton className="size-5 shrink-0 rounded-full" />
            <Skeleton className="h-4 w-4/5" />
          </div>
        ))}
      </div>
      <Skeleton className="h-12 w-full rounded-full" />
    </div>
  </div>
)
