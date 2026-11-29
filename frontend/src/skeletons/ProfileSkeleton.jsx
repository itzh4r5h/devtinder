import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const InfoSkeleton = ({ className = "w-24" }) => (
  <div className="space-y-2">
    <Skeleton className="h-4 w-16" />
    <Skeleton className={`h-6 sm:h-7 max-w-full ${className}`} />
  </div>
)

// mirrors Profile.jsx: completion bar, picture card, details card
export const ProfileSkeleton = () => {
  return (
    <section className="flex-1 flex flex-col items-center justify-center gap-5 py-5 w-full">
      <div className="w-full space-y-2">
        <Skeleton className="h-6 w-40 mx-auto" />
        <div className="flex items-center gap-4">
          <Skeleton className="h-1.5 flex-1 rounded-full" />
          <Skeleton className="h-6 w-12" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[4fr_8fr] gap-5 w-full flex-1">
        <Card className="card border border-white/10 rounded-3xl p-4 py-6 w-full min-w-0">
          <CardContent className="flex flex-col gap-5 p-0 justify-center items-center h-full">
            <Skeleton className="h-8 w-36" />
            <div className="relative">
              <Skeleton className="size-60 sm:size-72 md:size-48 lg:size-64 xl:size-80 rounded-full" />
              <Skeleton className="absolute right-1 bottom-1 lg:right-3 lg:bottom-2 size-10 rounded-full" />
            </div>
          </CardContent>
        </Card>

        <Card className="card border border-white/10 rounded-3xl p-4 sm:p-6 w-full min-w-0 relative">
          <Skeleton className="absolute right-4 top-4 size-10 rounded-full" />
          <CardContent className="flex justify-center flex-col h-full gap-6 p-0">
            <div className="flex flex-col gap-5 justify-center md:px-5">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-5 gap-y-4 pr-12">
                <InfoSkeleton className="w-28" />
                <InfoSkeleton />
                <InfoSkeleton className="w-10" />
              </div>

              <div className="space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-6 w-full" />
                <Skeleton className="h-6 w-3/4" />
              </div>

              <div className="space-y-2">
                <Skeleton className="h-4 w-12" />
                <div className="flex flex-wrap gap-2">
                  {["w-16", "w-20", "w-14", "w-24", "w-16", "w-20"].map((w, i) => (
                    <Skeleton key={i} className={`h-7 rounded-full ${w}`} />
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-5 gap-y-4">
                <InfoSkeleton className="w-12" />
                <InfoSkeleton className="w-20" />
                <span className="col-span-2 sm:col-span-1">
                  <InfoSkeleton className="w-36" />
                </span>
              </div>

              <div className="space-y-2">
                <Skeleton className="h-4 w-16" />
                <div className="flex gap-4 sm:gap-6">
                  {[0, 1, 2].map((i) => (
                    <Skeleton key={i} className="size-10 rounded-full" />
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
};
