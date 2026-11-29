import { LockKeyhole } from "lucide-react";
import { formatLockTime } from "@/hooks/useSettingsLock";

export const LockBanner = ({ secondsLeft, children }) => (
  <div className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
    <LockKeyhole className="mt-0.5 size-4 shrink-0" />
    <p>
      {children} <span className="font-semibold tabular-nums">{formatLockTime(secondsLeft)}</span>.
    </p>
  </div>
)

export const SettingsLockBanner = ({ secondsLeft }) =>
  secondsLeft > 0 ? (
    <LockBanner secondsLeft={secondsLeft}>Too many wrong passwords. Try again in</LockBanner>
  ) : null
