// ─── src/components/fitbite/WeeklySummaryCard.tsx ────────────────────────────
import { motion } from "framer-motion";
import { CalendarCheck, Footprints, Droplets, Dumbbell, Flame, Zap } from "lucide-react";
import type { WeeklySummary } from "@/lib/fitness-data";

interface Props {
  summary:    WeeklySummary;
  className?: string;
}

function GoalRow({
  icon: Icon, label, days, total, delay,
}: {
  icon: typeof Footprints;
  label: string;
  days: number;
  total: number;
  delay: number;
}) {
  const pct = total > 0
  ? Math.min(Math.round((days / total) * 100), 100)
  : 0;
  const met = pct >= 100;

  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true }}
      transition={{ delay }}
      className="flex items-center gap-3"
    >
      <span
        className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl text-primary-foreground
          ${met ? "gradient-leaf" : "bg-muted"}`}
      >
        <Icon className={`h-4 w-4 ${met ? "" : "text-muted-foreground"}`} />
      </span>

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
          <span className="text-sm font-medium">{label}</span>
          <span className={`text-xs font-bold tabular-nums ${met ? "text-primary" : "text-muted-foreground"}`}>
            {days} / {total} days
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-muted">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.7, ease: "easeOut", delay }}
            className={`h-full rounded-full ${met ? "gradient-leaf" : "gradient-sun"}`}
          />
        </div>
      </div>
    </motion.div>
  );
}

export function WeeklySummaryCard({ summary, className = "" }: Props) {
  const rows = [
    { icon: Footprints, label: "Steps Goal",    days: summary.stepGoalDays,     delay: 0.05 },
    { icon: Droplets,   label: "Water Goal",    days: summary.waterGoalDays,    delay: 0.10 },
    { icon: Dumbbell,   label: "Workout Goal",  days: summary.workoutGoalDays,  delay: 0.15 },
    { icon: Flame,      label: "Calories Goal", days: summary.caloriesGoalDays, delay: 0.20 },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className={`rounded-3xl bg-card p-6 shadow-soft ${className}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <CalendarCheck className="h-5 w-5 text-primary" />
          <h3 className="font-display text-lg font-semibold">Weekly Summary</h3>
        </div>
        <div className="flex items-center gap-1.5 rounded-full bg-leaf/50 px-3 py-1">
          <Zap className="h-3.5 w-3.5 text-primary" />
          <span className="text-xs font-bold text-primary">
           {summary.streak > 0
  ? `${summary.streak} Day${summary.streak > 1 ? "s" : ""} 🔥`
  : "No Streak Yet"}
          </span>
        </div>
      </div>

      {/* Goal rows */}
      <div className="space-y-4">
        {rows.map(({ icon, label, days, delay }) => (
          <GoalRow
            key={label}
            icon={icon}
            label={label}
            days={days}
            total={summary.totalDays || 7}
            delay={delay}
          />
        ))}
      </div>

      {/* Streak footer */}
      <div className="mt-5 rounded-2xl gradient-leaf px-4 py-3 text-primary-foreground">
        <div className="text-xs opacity-80 mb-0.5">Current Streak</div>
        <div className="font-display text-2xl font-bold">
          {summary.streak === 0
            ? "Start today!"
            : `🔥 ${summary.streak} Day${summary.streak > 1 ? "s" : ""}`}
        </div>
        {summary.streak >= 3 && (
          <p className="mt-0.5 text-xs opacity-80">You're on fire — keep it going!</p>
        )}
      </div>
    </motion.div>
  );
}