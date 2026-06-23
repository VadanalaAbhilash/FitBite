// ─── components/fitbite/RecentActivity.tsx ───────────────────────────────────
import { Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Activity, ArrowRight } from "lucide-react";

export type ActivityEntry = {
  id:       string;
  date:     string;
  activity: string | null;
  steps:    number;
  workout:  number;
};

interface Props {
  entries:   ActivityEntry[];
  className?: string;
}

function activityEmoji(activity: string | null): string {
  const a = (activity ?? "").toLowerCase();
  if (a.includes("run"))  return "🏃";
  if (a.includes("walk")) return "🚶";
  if (a.includes("gym") || a.includes("weight")) return "🏋️";
  if (a.includes("cycl") || a.includes("bike"))  return "🚴";
  if (a.includes("swim"))  return "🏊";
  if (a.includes("yoga"))  return "🧘";
  if (a.includes("sport")) return "⚽";
  return "💪";
}

function relativeDay(dateStr: string): string {
  const log   = new Date(dateStr).toISOString().split("T")[0];
  const today = new Date().toISOString().split("T")[0];

  const diffMs   = new Date(today).getTime() - new Date(log).getTime();
  const diffDays = Math.round(diffMs / 86_400_000);

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  return `${diffDays} days ago`;
}

export function RecentActivity({ entries, className = "" }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className={`rounded-3xl bg-card p-6 shadow-soft ${className}`}
    >
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-primary" />
          <h3 className="font-display text-lg font-semibold">Recent Activities</h3>
        </div>
        <Link
          to="/fitness-history"
          className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline underline-offset-2"
        >
          View all <ArrowRight className="h-3 w-3" />
        </Link>
      </div>

      {entries.length === 0 ? (
        <p className="text-sm text-muted-foreground">No activities logged yet.</p>
      ) : (
        <div className="space-y-3">
          {entries.slice(0, 5).map((e, i) => (
            <motion.div
              key={e.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.06 }}
              className="flex items-center gap-3 rounded-2xl bg-leaf/30 px-4 py-3"
            >
              <span className="text-xl">{activityEmoji(e.activity)}</span>
              <div className="flex-1 min-w-0">
                <div className="font-medium truncate">{e.activity ?? "Activity"}</div>
                <div className="text-xs text-muted-foreground">
                  {e.steps.toLocaleString()} steps · {e.workout} min
                </div>
              </div>
              <span className="text-xs text-muted-foreground shrink-0">
                {relativeDay(e.date)}
              </span>
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
}