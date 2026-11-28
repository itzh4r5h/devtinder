import { Link } from "react-router";
import { useSelector } from "react-redux";
import { Crown } from "lucide-react";
import { formatPremiumDate, getPremiumPath, isPremium } from "@/lib/premium";
import { cn } from "@/lib/utils";

// premium badge + expiry + extend / renew link, used in the profile menu and the mobile drawer
export const PremiumStatus = ({ className, onNavigate }) => {
  const { user } = useSelector((state) => state.user)
  if (!user) return null

  const active = isPremium(user)

  return (
    <div className={cn("flex flex-col gap-2 rounded-xl border border-white/10 bg-white/5 p-3", className)}>
      <div className="flex items-center gap-2">
        <Crown className={cn("size-4", active ? "active-icon" : "text-muted-foreground")} />
        <span className={cn("text-sm font-bold uppercase tracking-wider", active ? "text-bg" : "text-muted-foreground")}>
          {active ? `${user.premiumPlan ?? ""} premium` : "no active plan"}
        </span>
      </div>
      {user.premiumExpiresAt && (
        <p className="text-sm text-muted-foreground whitespace-nowrap">
          {active ? "Expires on" : "Expired on"} {formatPremiumDate(user.premiumExpiresAt)}
        </p>
      )}
      <Link
        to={active ? "/pricing" : getPremiumPath(user)}
        onClick={onNavigate}
        className="button-bg rounded-full px-3 py-1 text-center text-sm font-bold text-foreground"
      >
        {active ? "Extend" : user.premiumExpiresAt ? "Renew" : "Buy premium"}
      </Link>
    </div>
  )
}
