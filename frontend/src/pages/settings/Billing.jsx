import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { useSelector } from "react-redux";
import { CreditCard, Crown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { getErrorMessage, getPaymentHistory } from "@/api/payment";
import { formatPremiumDate, formatRupees, getPremiumPath, isPremium } from "@/lib/premium";
import { cn } from "@/lib/utils";

const STATUS_STYLES = {
  paid: "border-green-500/40 bg-green-500/15 text-green-400",
  failed: "border-red-500/40 bg-red-500/15 text-red-400",
}

const PaymentRow = ({ payment }) => (
  <li className="flex flex-col gap-1 rounded-xl border border-white/10 bg-white/5 p-3 sm:flex-row sm:items-center sm:justify-between">
    <div className="flex flex-col">
      <span className="capitalize">
        {payment.plan} · {formatRupees(payment.amount)}
      </span>
      <span className="text-sm text-muted-foreground">
        {payment.status === "paid" && payment.periodStart && payment.periodEnd
          ? `${formatPremiumDate(payment.periodStart)} – ${formatPremiumDate(payment.periodEnd)}`
          : payment.failureReason || formatPremiumDate(payment.createdAt)}
      </span>
    </div>
    <div className="flex items-center gap-3 sm:flex-col sm:items-end sm:gap-1">
      <Badge className={cn("capitalize", STATUS_STYLES[payment.status] ?? "border-white/10 bg-white/5")}>
        {payment.status}
      </Badge>
      <span className="text-xs text-muted-foreground">{formatPremiumDate(payment.paidAt ?? payment.createdAt)}</span>
    </div>
  </li>
)

// current plan + payment history, in account settings
export const Billing = () => {
  const { user } = useSelector((state) => state.user)
  const [payments, setPayments] = useState(null)
  const [error, setError] = useState(null)
  const active = isPremium(user)

  const loadHistory = useCallback(() => {
    getPaymentHistory()
      .then((list) => {
        setPayments(list)
        setError(null)
      })
      .catch((err) => setError(getErrorMessage(err, "couldn't load your payments")))
  }, [])

  useEffect(() => {
    loadHistory()
  }, [loadHistory])

  return (
    <Card className="card border border-white/10 text-foreground rounded-3xl p-5 md:col-span-2 lg:col-span-3">
      <CardHeader>
        <h1 className="flex items-center justify-center gap-2 text-2xl text-center tracking-wider font-semibold capitalize">
          <CreditCard className="size-6" /> Billing
        </h1>
      </CardHeader>

      <CardContent className="p-0 flex flex-col gap-4">
        <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Crown className={cn("size-7 shrink-0", active ? "active-icon" : "text-muted-foreground")} />
            <div className="flex flex-col">
              <span className="text-lg capitalize">
                {active ? `${user.premiumPlan} premium` : user?.premiumExpiresAt ? "Premium expired" : "No active plan"}
              </span>
              {user?.premiumExpiresAt && (
                <span className="text-muted-foreground">
                  {active ? "Expires on" : "Expired on"} {formatPremiumDate(user.premiumExpiresAt)}
                  {active && " · no auto-renew"}
                </span>
              )}
            </div>
          </div>
          <Link
            to={active ? "/pricing" : getPremiumPath(user)}
            className="button-bg rounded-full px-5 py-2 text-center font-bold text-foreground"
          >
            {active ? "Extend" : user?.premiumExpiresAt ? "Renew" : "Buy premium"}
          </Link>
        </div>

        <Separator className="bg-white/10" />

        <h2 className="text-lg tracking-wide">Payment history</h2>
        {error ? (
          <div className="flex items-center gap-3 text-muted-foreground">
            <p>{error}</p>
            <Button variant="outline" size="sm" onClick={loadHistory} className="cursor-pointer border-white/10">
              try again
            </Button>
          </div>
        ) : !payments ? (
          <div className="flex flex-col gap-2">
            <Skeleton className="h-16 rounded-xl" />
            <Skeleton className="h-16 rounded-xl" />
          </div>
        ) : payments.length === 0 ? (
          <p className="text-muted-foreground">No payments yet.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {payments.map((payment) => (
              <PaymentRow key={payment._id ?? payment.razorpayOrderId} payment={payment} />
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
