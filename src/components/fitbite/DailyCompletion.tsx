// ─── src/components/fitbite/DailyCompletion.tsx ──────────────────────────────
import { motion } from "framer-motion";
import { Target } from "lucide-react";

interface Props {
  metCount:   number;     // how many goals hit (0–totalGoals)
  totalGoals: number;     // usually 4
  className?: string;
}

export function DailyCompletion({ metCount, totalGoals, className = "" }: Props) {
  const pct =
  totalGoals > 0
    ? Math.min(Math.round((metCount / totalGoals) * 100), 100)
    : 0;
  const allDone  = metCount === totalGoals;

  // SVG ring
  const radius = 44;
  const circ   = 2 * Math.PI * radius;
  const dash   = circ * (pct / 100);

  const ringColor =
  allDone
    ? "stroke-primary"
    : pct >= 75
    ? "stroke-green-500"
    : pct >= 50
    ? "stroke-yellow-500"
    : "stroke-red-400";
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className={`rounded-3xl bg-card p-6 shadow-soft flex flex-col items-center text-center ${className}`}
    >
      <div className="flex items-center gap-2 mb-4 self-start">
        <Target className="h-5 w-5 text-primary" />
        <h3 className="font-display text-lg font-semibold">Today's Progress</h3>
      </div>

      {/* Ring gauge */}
      <div className="relative">
        <svg width="120" height="120" className="-rotate-90">
          {/* Track */}
          <circle cx="60" cy="60" r={radius} fill="none" strokeWidth="12"
            className="stroke-muted" />
          {/* Progress */}
          <motion.circle
            cx="60" cy="60" r={radius} fill="none" strokeWidth="12"
            strokeLinecap="round"
            className={ringColor}
            initial={{ strokeDasharray: `0 ${circ}` }}
            animate={{ strokeDasharray: `${dash} ${circ}` }}
            transition={{ duration: 1, ease: "easeOut" }}
          />
        </svg>

        {/* Centre text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-3xl font-bold leading-none">{pct}%</span>
          <span className="text-[10px] text-muted-foreground mt-0.5">complete</span>
        </div>
      </div>

      <div className="mt-4 font-semibold text-sm">
        {metCount} / {totalGoals} Goals Completed
      </div>

      <div
        className={`mt-3 w-full rounded-2xl px-4 py-2.5 text-sm font-semibold ${
          allDone
            ? "gradient-leaf text-primary-foreground"
            : "bg-muted text-muted-foreground"
        }`}
      >
        {allDone
          ? "🏆 All goals completed today!"
          : pct >= 75
          ? "Almost there — final push! 💪"
          : pct >= 50
          ? "Halfway done — keep it up! ☀️"
          : "Let's get moving! 🚀"}
      </div>
    </motion.div>
  );
}