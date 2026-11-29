import { useAsyncError, useRevalidator } from "react-router";
import { RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

// <Await errorElement>: the loader's promise rejected. retry re-runs the route loaders
export const LoadError = ({ what = "this page", className }) => {
  const error = useAsyncError()
  const revalidator = useRevalidator()
  const retrying = revalidator.state === "loading"
  // the thunks reject with the server's message as a string
  const message = typeof error === "string" ? error : error?.message

  return (
    <div className={cn("flex flex-1 flex-col items-center justify-center gap-3 py-10 text-center text-muted-foreground", className)}>
      <p className="text-lg">couldn't load {what}</p>
      {message && <p className="text-sm">{message}</p>}
      <Button
        variant="outline"
        onClick={() => revalidator.revalidate()}
        disabled={retrying}
        className="cursor-pointer rounded-full border-white/10"
      >
        {retrying ? <Spinner /> : <RotateCw />} try again
      </Button>
    </div>
  )
}
