// ─── components/fitbite/StreakCard.tsx ────────────────────────────────────────
import { motion } from "framer-motion";
import { Flame } from "lucide-react";
import { streakLabel } from "@/lib/Streak";

interface Props {
  streak: number;
  className?: string;
}

export function StreakCard({ streak, className = "" }: Props) {
  const label = streakLabel(streak);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`rounded-3xl bg-card p-6 shadow-soft flex items-center gap-4 ${className}`}
    >
      <span
        className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-2xl
          ${streak >= 7 ? "gradient-sun" : "gradient-leaf"} text-primary-foreground shadow-pop`}
      >
        <Flame className="h-7 w-7" />
      </span>
      <div>
        <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Current Streak
        </div>
        <div className="font-display text-2xl font-bold mt-0.5">{label}</div>
        {streak === 0 && (
          <div className="text-xs text-muted-foreground mt-1">
            Log today's activity to start your streak!
          </div>
        )}
        {streak >= 3 && (
          <div className="text-xs text-primary font-medium mt-1">
            Keep it up — you're on fire!
          </div>
        )}
      </div>
    </motion.div>
  );
}