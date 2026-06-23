// ─── src/components/fitbite/GoalCard.tsx ─────────────────────────────────────
import { motion } from "framer-motion";
import { Zap } from "lucide-react";

export interface GoalProgress {
  label: string;
  value: string;
  p:     number;
  zest?: boolean;
}

interface Props {
  goals:      GoalProgress[];
  className?: string;
}

export function GoalCard({ goals, className = "" }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4, scale: 1.01 }}
      viewport={{ once: true }}
      transition={{ duration: 0.25 }}
      className={`rounded-3xl bg-card p-6 shadow-soft ${className}`}
    >
      {/* Header */}
      <div className="flex items-center gap-2 mb-5">
        <Zap className="h-5 w-5 text-primary" aria-hidden="true" />
        <h3 className="font-display text-lg font-semibold">Today's Goals</h3>
      </div>

      {/* Empty state */}
      {goals.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <span className="text-4xl" aria-hidden="true">🎯</span>
          <p className="mt-3 font-semibold">No goals available</p>
          <p className="text-sm text-muted-foreground">
            Add today's goals to begin tracking your progress.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {goals.map((g) => {
            const clamped = Math.min(g.p, 100);
            return (
              <motion.div
                key={g.label}
                whileHover={{ y: -2, scale: 1.01 }}
                transition={{ duration: 0.2 }}
              >
                <div className="flex items-center justify-between mb-1.5 text-sm">
                  <span className="font-medium">{g.label}</span>
                  <span className="font-semibold tabular-nums text-xs">
                    {g.value}{" "}
                    <span
                      className={`font-bold ${
                        g.p >= 100 ? "text-primary" : g.zest ? "text-zest" : "text-muted-foreground"
                      }`}
                    >
                      {clamped}%
                    </span>
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${clamped}%` }}
                    transition={{ duration: 0.7, ease: "easeOut" }}
                    className={`h-full rounded-full ${
                      g.p >= 100 ? "gradient-leaf" : g.zest ? "gradient-sun" : "gradient-leaf"
                    }`}
                  />
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}