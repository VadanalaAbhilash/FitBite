// ─── src/components/fitbite/InsightsCard.tsx ─────────────────────────────────
import { motion } from "framer-motion";

export interface Insight {
  kind: "success" | "fire" | "info" | "warning";
  icon: string;
  text: string;
}

interface Props {
  insights:   Insight[];
  className?: string;
}

const KIND_STYLES: Record<Insight["kind"], string> = {
  success: "bg-green-50  border-green-200  shadow-sm dark:bg-green-950/30  dark:border-green-800",
  fire:    "bg-orange-50 border-orange-200 shadow-sm dark:bg-orange-950/30 dark:border-orange-800",
  info:    "bg-blue-50   border-blue-200   shadow-sm dark:bg-blue-950/30   dark:border-blue-800",
  warning: "bg-amber-50  border-amber-200  shadow-sm dark:bg-amber-950/30  dark:border-amber-800",
};

export function InsightsCard({ insights, className = "" }: Props) {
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
          <span className="text-lg" aria-hidden="true">💡</span>
          <h3 className="font-display text-lg font-semibold">Today's Insights</h3>
        </div>
        {insights.length > 0 && (
          <span className="rounded-full bg-primary/10 px-2 py-1 text-xs font-semibold text-primary">
            {insights.length}
          </span>
        )}
      </div>

      {/* Empty state */}
      {insights.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <span className="text-4xl" aria-hidden="true">💡</span>
          <p className="mt-3 font-semibold">No insights available</p>
          <p className="text-sm text-muted-foreground">
            Log today's activity to receive personalized recommendations.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {insights.map((ins, i) => (
            <motion.div
              key={`${ins.kind}-${i}`}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              whileHover={{ y: -3, scale: 1.02 }}
              transition={{ delay: i * 0.07, duration: 0.25 }}
              className={`flex items-start gap-3 rounded-2xl border px-4 py-3 ${KIND_STYLES[ins.kind]}`}
            >
              <span aria-hidden="true" className="text-xl shrink-0 leading-none mt-0.5">
                {ins.icon}
              </span>
              <p className="text-sm font-medium leading-snug">{ins.text}</p>
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
}