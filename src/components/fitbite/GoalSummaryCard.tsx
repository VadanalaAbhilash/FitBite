// ─── src/components/fitbite/GoalSummaryCard.tsx ──────────────────────────────
import { motion } from "framer-motion";
import { Zap } from "lucide-react";

export interface GoalCheck {
  label: string;
  met:   boolean;
}

interface Props {
  checks:     GoalCheck[];
  className?: string;
}

export function GoalSummaryCard({ checks, className = "" }: Props) {
  const metCount = checks.filter((c) => c.met).length;
  const allMet   = checks.length > 0 && metCount === checks.length;
  const progress = checks.length ? Math.round((metCount / checks.length) * 100) : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className={`rounded-3xl bg-card p-6 shadow-soft ${className}`}
    >
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <Zap className="h-5 w-5 text-primary" aria-hidden="true" />
        <h3 className="font-display text-lg font-semibold">Goal Summary</h3>
      </div>

      {/* Empty state */}
      {checks.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <span className="text-4xl" aria-hidden="true">🎯</span>
          <p className="mt-3 font-semibold">No goals available</p>
          <p className="text-sm text-muted-foreground">
            Add today's goals to begin tracking.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {checks.map((g) => (
              <motion.div
                key={g.label}
                whileHover={{ y: -4, scale: 1.03 }}
                transition={{ duration: 0.2 }}
                className={`flex flex-col items-center gap-1.5 rounded-2xl px-4 py-4 text-center ${
                  g.met ? "bg-leaf/40" : "bg-muted/50"
                }`}
              >
                <span className="text-2xl" aria-hidden="true">
                  {g.met ? "✅" : "⭕"}
                </span>
                <span className="font-medium text-sm">{g.label}</span>
                <span className={`text-xs font-bold ${g.met ? "text-primary" : "text-muted-foreground"}`}>
                  {g.met ? "Done" : "Pending"}
                </span>
              </motion.div>
            ))}
          </div>

          {/* Footer */}
          <div
            className={`mt-4 rounded-2xl px-4 py-3 text-sm font-semibold text-center ${
              allMet ? "gradient-leaf text-primary-foreground" : "bg-muted"
            }`}
          >
            {allMet
              ? "🏆 All goals completed today!"
              : `${progress}% completed (${metCount}/${checks.length})`}
          </div>
        </>
      )}
    </motion.div>
  );
}