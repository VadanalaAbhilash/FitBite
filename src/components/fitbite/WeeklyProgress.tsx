// ─── components/fitbite/WeeklyProgress.tsx ───────────────────────────────────
// Horizontal bar chart showing steps for every day of the current week (Mon–Sun).
// Days with no log render as a zero bar so the layout is always complete.
import { motion } from "framer-motion";
import { CalendarDays } from "lucide-react";

export type WeekDay = {
  day:     string;   // "Mon" … "Sun"
  date:    string;   // "YYYY-MM-DD"
  steps:   number;
  isToday: boolean;
};

interface Props {
  days:      WeekDay[];
  stepGoal?: number;
  className?: string;
}

export function WeeklyProgress({ days, stepGoal = 10000, className = "" }: Props) {
  const maxVal = Math.max(stepGoal, ...days.map((d) => d.steps));

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className={`rounded-3xl bg-card p-6 shadow-soft ${className}`}
    >
      <div className="flex items-center gap-2 mb-5">
        <CalendarDays className="h-5 w-5 text-primary" />
        <h3 className="font-display text-lg font-semibold">Weekly Progress</h3>
        <span className="ml-auto text-xs text-muted-foreground">
          Goal: {stepGoal.toLocaleString()} steps/day
        </span>
      </div>

      <div className="space-y-2.5">
        {days.map((d, i) => {
          const pct    = maxVal > 0 ? Math.min((d.steps / maxVal) * 100, 100) : 0;
          const metGoal = d.steps >= stepGoal;

          return (
            <div key={d.date} className="flex items-center gap-3">
              {/* Day label */}
              <span
                className={`w-8 shrink-0 text-xs font-semibold ${
                  d.isToday ? "text-primary" : "text-muted-foreground"
                }`}
              >
                {d.day}
              </span>

              {/* Bar */}
              <div className="relative flex-1 h-6 rounded-full bg-muted overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{ duration: 0.6, delay: i * 0.05, ease: "easeOut" }}
                  className={`h-full rounded-full ${
                    d.isToday
                      ? "gradient-sun"
                      : metGoal
                      ? "gradient-leaf"
                      : "bg-muted-foreground/30"
                  }`}
                  style={{ minWidth: d.steps > 0 ? 8 : 0 }}
                />
                {/* Goal marker */}
                <div
                  className="absolute top-0 bottom-0 w-px bg-primary/40 z-10"
                  style={{
  left: `${maxVal > 0 ? Math.min((stepGoal / maxVal) * 100, 100) : 0}%`,
}}

                />
              </div>

              {/* Value */}
              <span
                className={`w-16 shrink-0 text-right text-xs tabular-nums font-medium ${
                  metGoal ? "text-primary" : "text-muted-foreground"
                }`}
              >
                {d.steps > 0 ? d.steps.toLocaleString() : "—"}
              </span>
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex items-center gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 rounded-full bg-primary" /> Goal met
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 rounded-full gradient-sun" /> Today
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-px w-4 bg-primary/40" /> Target line
        </span>
      </div>
    </motion.div>
  );
}