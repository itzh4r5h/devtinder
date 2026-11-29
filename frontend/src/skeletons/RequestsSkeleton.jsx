import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

// mirrors Received / Sent: same grid, same card, sent cards have the cancel button
export const RequestsSkeleton = ({ sent = false }) => {
  return (
    <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:justify-center sm:items-start sm:gap-5 lg:gap-6 mt-8 sm:mt-10 w-full">
      {Array.from({ length: 6 }).map((_, index) => (
        <div key={index} className="w-full sm:max-w-60 md:max-w-50 lg:max-w-70">
          <Card className="relative card border border-white/10 gap-4 rounded-xl sm:rounded-3xl w-full p-2 sm:p-4">
            <CardContent className="flex p-0 flex-col gap-2 pb-11 sm:pb-14">
              <div className="relative w-full h-35 sm:h-50 md:h-40 lg:h-60">
                <Skeleton className="w-full h-full rounded-lg sm:rounded-2xl" />
                <div className="absolute -bottom-11 sm:-bottom-14 flex w-full flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-5 sm:h-6 w-2/3" />
                    <Skeleton className="size-5 shrink-0 rounded-full" />
                  </div>
                  <Skeleton className="h-3 sm:h-4 w-1/2" />
                </div>
              </div>
            </CardContent>
            {sent && <Skeleton className="h-10 w-full rounded-full" />}
          </Card>
        </div>
      ))}
    </div>
  )
}
