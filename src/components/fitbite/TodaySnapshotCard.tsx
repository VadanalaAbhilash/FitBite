// ─── src/components/fitbite/TodaySnapshotCard.tsx ────────────────────────────
import { motion } from "framer-motion";
import { Plus } from "lucide-react";
import { Link } from "@tanstack/react-router";

interface SnapshotStat {
  label: string;
  value: string;
  p:     number;
}

interface Props {
  activity:   string;
  stats:      SnapshotStat[];
  className?: string;
}

function activityColor(activity: string): string {
  if (activity === "Running") return "bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300";
  if (activity === "Walking") return "bg-green-100  text-green-700  dark:bg-green-950/40  dark:text-green-300";
  return "bg-primary/10 text-primary";
}

export function TodaySnapshotCard({ activity, stats, className = "" }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className={`rounded-3xl bg-card p-6 shadow-soft ${className}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-display text-xl font-semibold">Today's Snapshot</h3>
        <div className={`rounded-full px-3 py-1 text-xs font-semibold ${activityColor(activity)}`}>
          {activity}
        </div>
      </div>

      {/* Empty state */}
      {stats.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <span className="text-4xl" aria-hidden="true">📊</span>
          <p className="mt-3 font-semibold">No activity recorded today</p>
          <p className="text-sm text-muted-foreground">
            Start tracking to view today's summary.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {stats.map((s) => (
            <motion.div
              key={s.label}
              whileHover={{ y: -4, scale: 1.03 }}
              transition={{ duration: 0.2 }}
              className="rounded-2xl bg-leaf/40 px-4 py-3"
            >
              <div className="text-xs text-muted-foreground mb-1">{s.label}</div>
              <div className="font-display text-xl font-bold">{s.value}</div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(s.p, 100)}%` }}
                  transition={{ duration: 0.7, ease: "easeOut" }}
                  className="h-full gradient-leaf rounded-full"
                />
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* CTA */}
      <Link
        to="/fitness-tracker"
        className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-all hover:scale-105 hover:shadow-pop"
      >
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        Update today's activity
      </Link>
    </motion.div>
  );
}