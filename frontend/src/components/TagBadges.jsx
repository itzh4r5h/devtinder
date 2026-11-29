import { Badge } from "@/components/ui/badge";
import { TAG_COLORS, TAG_LABELS } from "@/constants/tag";
import { cn } from "@/lib/utils";

// how many tags fit in two rows: the mobile card is narrower than the sm+ one
const VISIBLE_MOBILE = 3
const VISIBLE_SM = 5

const badgeClass = "text-foreground leading-4 sm:text-sm h-7 px-3"

// tags on the swipe / request cards: always two rows at most (fixed height, so the cards in
// a stack line up and nothing spills onto the buttons), the rest is a "+n" badge
export const TagBadges = ({ tags = [], className }) => {
  const hiddenMobile = tags.length - VISIBLE_MOBILE
  const hiddenSm = tags.length - VISIBLE_SM

  return (
    <div className={cn("flex h-16 flex-wrap content-start gap-2 overflow-hidden", className)}>
      {tags.slice(0, VISIBLE_SM).map((tag, index) => {
        const key = tag.toLowerCase()
        return (
          <Badge
            key={key}
            className={cn(
              badgeClass,
              TAG_COLORS[key] ?? "bg-neutral-500",
              index >= VISIBLE_MOBILE && "hidden sm:inline-flex"
            )}
          >
            {TAG_LABELS[key] ?? tag}
          </Badge>
        )
      })}

      {hiddenMobile > 0 && (
        <Badge className={cn(badgeClass, "bg-white/10 sm:hidden")}>+{hiddenMobile}</Badge>
      )}
      {hiddenSm > 0 && (
        <Badge className={cn(badgeClass, "hidden bg-white/10 sm:inline-flex")}>+{hiddenSm}</Badge>
      )}
    </div>
  )
}
