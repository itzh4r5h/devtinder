import { Skeleton } from "@/components/ui/skeleton";
import { ChatSkeleton } from "./ChatSkeleton";

const ConnectionCardSkeleton = () => (
  <div className="card border border-white/10 rounded-xl p-4 w-full shrink-0">
    <div className="flex items-center gap-5">
      <Skeleton className="size-14 shrink-0 rounded-full" />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="h-5 w-28" />
          <Skeleton className="h-3 w-10" />
        </div>
        <Skeleton className="h-4 w-full max-w-48" />
      </div>
      <Skeleton className="h-6 w-1.5 rounded-full" />
    </div>
  </div>
)

// mirrors Connections.jsx. on mobile an open chat replaces the list
export const ConnectionsSkeleton = ({ chatOpen = false }) => {
  return (
    <section className="flex-1 min-h-0 w-full grid grid-cols-1 md:grid-cols-[4fr_8fr] md:gap-3 py-3">
      <div className={`${chatOpen ? "hidden md:flex" : "flex"} flex-col gap-3 min-h-0 overflow-hidden`}>
        {Array.from({ length: 8 }).map((_, index) => (
          <ConnectionCardSkeleton key={index} />
        ))}
      </div>

      <div className={`${chatOpen ? "flex" : "hidden md:flex"} min-h-0 card border border-white/10 rounded-xl overflow-hidden`}>
        <ChatSkeleton />
      </div>
    </section>
  );
};
