import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

// alternating received / sent bubbles, widths vary so it reads as a conversation
const BUBBLES = [
  { mine: false, w: "w-40" },
  { mine: false, w: "w-56" },
  { mine: true, w: "w-48" },
  { mine: false, w: "w-32" },
  { mine: true, w: "w-60" },
  { mine: true, w: "w-36" },
  { mine: false, w: "w-52" },
]

// message area while a thread loads (ChatMessages)
export const ChatMessagesSkeleton = () => (
  <div className="flex flex-1 flex-col justify-end gap-2 overflow-hidden px-3 py-4 md:px-5" aria-busy="true">
    {BUBBLES.map(({ mine, w }, i) => (
      <Skeleton
        key={i}
        className={cn("h-9 max-w-[85%] md:max-w-[70%] rounded-2xl", w, mine ? "self-end bg-white/15" : "self-start")}
      />
    ))}
  </div>
)

// header + messages + composer, mirrors Chat.jsx
export const ChatSkeleton = () => (
  <div className="flex min-h-0 w-full flex-1 flex-col">
    <div className="flex items-center gap-3 border-b border-white/10 px-3 py-3 md:px-5">
      <Skeleton className="size-11 shrink-0 rounded-full" />
      <div className="flex flex-1 flex-col gap-1.5">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-3.5 w-16" />
      </div>
      <Skeleton className="size-6 rounded-full" />
    </div>
    <ChatMessagesSkeleton />
    <div className="border-t border-white/10 p-3 md:px-5">
      <Skeleton className="h-11 w-full rounded-2xl" />
    </div>
  </div>
)
