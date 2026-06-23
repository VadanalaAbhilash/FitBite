// ─── src/components/fitbite/RewardProgressCard.tsx ──────────────────────────
import { motion } from "framer-motion";
import { Trophy } from "lucide-react";

export interface NextReward {
  label:        string;
  pointsNeeded: number;
  progressPct:  number;
}

interface Props {
  points:      number;
  nextReward?: NextReward | null;
  className?:  string;
}

export function RewardProgressCard({ points, nextReward, className = "" }: Props) {
  const level =
    points >= 5000
      ? "Elite"
      : points >= 2000
      ? "Gold"
      : points >= 1000
      ? "Silver"
      : "Bronze";

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4, scale: 1.02 }}
      transition={{ duration: 0.25 }}
      viewport={{ once: true }}
      className={`rounded-3xl bg-card p-6 shadow-soft ${className}`}
    >
      {/* Improvement #2 — Trophy icon with gradient background */}
      <div className="grid h-12 w-12 place-items-center rounded-2xl gradient-sun text-primary-foreground">
        <Trophy className="h-6 w-6" />
      </div>

      {/* Improvement #3 — Bigger points display */}
      <div className="mt-3 font-display text-3xl font-bold">
        {points.toLocaleString()} points
      </div>

      {/* Improvement #6 — Dynamic reward level badge */}
      <div className="mt-2 inline-flex rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
        {level} Member
      </div>

      <p className="mt-2 text-sm text-muted-foreground">
        {points < 500
          ? "Good start — keep logging!"
          : points < 1500
          ? "Great streak — keep going!"
          : "Amazing! Check your coupons."}
      </p>

      {nextReward ? (
        <>
          <p className="mt-2 text-xs text-muted-foreground">
            <span className="font-semibold text-primary">
              {nextReward.pointsNeeded} pts
            </span>{" "}
            left for <span className="font-semibold">{nextReward.label}</span>
          </p>

          {/* Progress bar */}
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${nextReward.progressPct}%` }}
              transition={{ duration: 0.7 }}
              className="h-full gradient-sun rounded-full"
            />
          </div>

          {/* Improvement #4 & #7 — Animated progress percentage */}
          <div className="mt-2 flex justify-end">
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="text-xs font-semibold text-primary"
            >
              {nextReward.progressPct}% Completed
            </motion.span>
          </div>
        </>
      ) : (
        /* Improvement #5 — Polished empty state */
        <div className="mt-3 rounded-xl bg-leaf/40 p-3 text-sm font-semibold text-primary">
          🎉 Congratulations! You've unlocked every available reward.
        </div>
      )}
    </motion.div>
  );
}