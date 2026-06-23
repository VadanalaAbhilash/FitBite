// ─── src/components/fitbite/HealthScoreCard.tsx ──────────────────────────────
import { motion } from "framer-motion";
import { Activity } from "lucide-react";
import { type HealthBreakdown, healthScoreLabel } from "@/lib/fitness-data";

interface Props {
  breakdown:  HealthBreakdown;
  className?: string;
}

const ITEMS = [
  { key: "steps"    as const, label: "Steps",    max: 30, color: "bg-primary"    },
  { key: "workout"  as const, label: "Workout",  max: 25, color: "bg-primary"    },
  { key: "water"    as const, label: "Water",    max: 20, color: "bg-sky-400"    },
  { key: "calories" as const, label: "Calories", max: 15, color: "bg-orange-400" },
  { key: "bmi"      as const, label: "BMI",      max: 10, color: "bg-violet-400" },
];

export function HealthScoreCard({ breakdown, className = "" }: Props) {
  const radius = 40;
  const circ   = 2 * Math.PI * radius;
  const dash   = circ * (breakdown.total / 100);

  const ringColor =
    breakdown.total >= 85
      ? "stroke-green-500"
      : breakdown.total >= 70
      ? "stroke-yellow-500"
      : breakdown.total >= 40
      ? "stroke-orange-500"
      : "stroke-red-500";

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      whileHover={{
        y: -4,
        scale: 1.02,
      }}
      viewport={{ once: true }}
      className={`rounded-3xl bg-card p-6 shadow-soft ${className}`}
    >
      <div className="flex items-center gap-2 mb-5">
        <Activity className="h-5 w-5 text-primary" />
        <h3 className="font-display text-lg font-semibold">Health Score</h3>
      </div>

      <div className="flex items-center gap-6">
        {/* Ring */}
        <div className="relative shrink-0">
          <svg width="100" height="100" className="-rotate-90">
            <circle cx="50" cy="50" r={radius} fill="none" strokeWidth="10" className="stroke-muted" />
            <motion.circle
              cx="50" cy="50" r={radius} fill="none" strokeWidth="10"
              strokeLinecap="round" className={ringColor}
              initial={{ strokeDasharray: `0 ${circ}` }}
              animate={{ strokeDasharray: `${dash} ${circ}` }}
              transition={{ duration: 1, ease: "easeOut" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-display text-2xl font-bold leading-none">{breakdown.total}</span>
            <span className="text-[10px] text-muted-foreground">/100</span>
          </div>
        </div>

        {/* Breakdown bars */}
        <div className="flex-1 space-y-2.5">
          {ITEMS.map((item) => {
            const score = breakdown[item.key];
            const pct = Math.min(
              Math.round((score / item.max) * 100),
              100
            );
            return (
              <div key={item.key}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-muted-foreground">{item.label}</span>
                  <span className="font-semibold">{score}/{item.max}</span>
                </div>
                <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.6, ease: "easeOut" }}
                    className={`h-full rounded-full ${item.color}`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div
        className={`mt-4 rounded-xl px-4 py-2 text-sm font-semibold ${
          breakdown.total >= 85
            ? "bg-green-100 text-green-700"
            : breakdown.total >= 70
            ? "bg-yellow-100 text-yellow-700"
            : "bg-red-100 text-red-700"
        }`}
      >
        {healthScoreLabel(breakdown.total)}
      </div>
    </motion.div>
  );
}