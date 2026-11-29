import { Suspense } from "react";
import { Await, Link, useLoaderData } from "react-router";
import { useSelector } from "react-redux";
import { ShieldCheck } from "lucide-react";
import { PlanCard, PlanCardSkeleton } from "@/pages/pricing/PlanCard";
import { getPremiumPath, isPremium } from "@/lib/premium";

// couldn't load the plans: point to the pricing page instead of an error on the landing page
const PlansUnavailable = () => (
  <p className="text-center text-muted-foreground md:col-span-2">
    See all plans on the{" "}
    <Link to="/pricing" className="text-bg font-semibold">
      pricing page
    </Link>
    .
  </p>
)

// home page pricing, same cards as /pricing but the button links instead of opening checkout
export const PricingPreview = () => {
  const { plansPromise } = useLoaderData()
  const { isLoggedIn } = useSelector((state) => state.auth)
  const { user } = useSelector((state) => state.user)

  // logged out: sign up first. logged in: the pricing / renew page, which runs checkout
  const target = !isLoggedIn ? "/signup" : isPremium(user) ? "/pricing" : getPremiumPath(user)
  const label = (plan) => (isLoggedIn && isPremium(user) ? "View plans" : `Get ${plan.name.toLowerCase()}`)

  return (
    <section className="flex flex-col items-center">
      <h3 className="text-secondary text-xl capitalize text-center tracking-wide">pricing</h3>
      <h1 className="text-foreground text-3xl sm:text-4xl font-semibold capitalize text-center tracking-wide leading-11">
        simple plans, all features
      </h1>
      <p className="mt-3 max-w-xl text-center text-lg text-muted-foreground tracking-wide">
        Every plan unlocks the full app. Pick how long you want it.
      </p>

      <div className="mt-10 grid w-full max-w-4xl grid-cols-1 gap-6 md:grid-cols-2">
        <Suspense fallback={[false, true].map((featured) => <PlanCardSkeleton key={String(featured)} featured={featured} />)}>
          <Await resolve={plansPromise} errorElement={<PlansUnavailable />}>
            {(plans) =>
              plans.map((plan) => (
                <PlanCard
                  key={plan.id}
                  plan={plan}
                  featured={plan.id === "yearly"}
                  to={target}
                  ctaLabel={label(plan)}
                />
              ))
            }
          </Await>
        </Suspense>
      </div>

      <p className="mt-6 flex items-center gap-2 text-center text-sm text-muted-foreground">
        <ShieldCheck className="size-4 shrink-0" />
        One-time payment, no auto-renew. Payments are secured by Razorpay.
      </p>
    </section>
  )
}
