// ─── src/components/fitbite/MonthlySummary.tsx ───────────────────────────────
import { motion } from "framer-motion";
import { CalendarDays, Footprints, Flame, Clock, Droplets } from "lucide-react";
import type { MonthlySummary as MSType } from "@/lib/fitness-data";

interface Props {
  summary:    MSType;
  monthLabel: string;   // e.g. "June 2025"
  className?: string;
}

export function MonthlySummary({ summary, monthLabel, className = "" }: Props) {
  const stats = [
    {
      icon:  Footprints,
      label: "Total Steps",
      value: summary.totalSteps >= 1_000_000
        ? `${(summary.totalSteps / 1_000_000).toFixed(2)}M`
        : summary.totalSteps.toLocaleString(),
      unit:  "steps",
      grad:  "gradient-leaf",
    },
    {
      icon:  Flame,
      label: "Calories Burned",
      value: summary.totalCalsBurned.toLocaleString(),
      unit:  "kcal",
      grad:  "gradient-sun",
    },
    {
      icon:  Clock,
      label: "Workout Time",
      value: summary.totalWorkoutMin >= 60
        ? `${(summary.totalWorkoutMin / 60).toFixed(1)}`
        : String(summary.totalWorkoutMin),
      unit:  summary.totalWorkoutMin >= 60 ? "hrs" : "min",
      grad:  "gradient-leaf",
    },
    {
      icon:  Droplets,
      label: "Water Intake",
      value: summary.totalWaterMl
        ? (summary.totalWaterMl / 1000).toFixed(1)
        : "0",
      unit:  "L",
      grad:  "gradient-sun",
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className={`rounded-3xl bg-card p-6 shadow-soft ${className}`}
    >
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-5 w-5 text-primary" />
          <h3 className="font-display text-lg font-semibold">{monthLabel} Summary</h3>
        </div>
        <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
          {summary.activeDays} Active Days
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {stats.map(({ icon: Icon, label, value, unit, grad }, i) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 8 }}
            whileInView={{ opacity: 1, y: 0 }}
            whileHover={{
              y: -4,
              scale: 1.03,
            }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.07 }}
            className="rounded-2xl bg-muted/50 p-4"
          >
            <span
              className={`grid h-9 w-9 place-items-center rounded-xl ${grad} text-primary-foreground mb-3`}
            >
              <Icon className="h-4 w-4" />
            </span>
            <div className="text-xs text-muted-foreground mb-1">{label}</div>
            <div className="font-display text-xl font-bold leading-none">
              {Number(value) > 0 ? (
                <>
                  {value}
                  <span className="text-sm font-normal text-muted-foreground ml-1">
                    {unit}
                  </span>
                </>
              ) : (
                <span className="text-base text-muted-foreground">
                  No data
                </span>
              )}
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}