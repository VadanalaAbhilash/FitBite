// ─── src/components/fitbite/RewardChip.tsx ───────────────────────────────────
import { motion } from "framer-motion";
import { Trophy } from "lucide-react";
import type { NextReward } from "@/components/fitbite/RewardProgressCard";

interface Props {
  points:      number;
  nextReward?: NextReward | null;
  className?:  string;
}

export function RewardChip({ points, nextReward, className = "" }: Props) {
  // Improvement #2 — Dynamic reward level
  const level =
    points >= 5000
      ? "Elite"
      : points >= 2000
      ? "Gold"
      : points >= 1000
      ? "Silver"
      : "Bronze";

  return (
    // Improvement #1 — Hover animation on wrapper
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      whileInView={{ opacity: 1, y: 0 }}
      whileHover={{ y: -3, scale: 1.01 }}
      viewport={{ once: true }}
      className={`flex flex-col items-end gap-2 ${className}`}
    >
      {/* Points chip */}
      <div className="flex items-center gap-3 rounded-2xl bg-card px-4 py-3 shadow-soft hover:shadow-pop transition-all">
        {/* Improvement #3 & #8 — Bigger icon + aria-label */}
        <span
          aria-label="Reward Points"
          className="grid h-12 w-12 place-items-center rounded-xl gradient-sun text-primary-foreground"
        >
          <Trophy className="h-6 w-6" />
        </span>

        <div>
          <div className="text-xs text-muted-foreground">Reward Points</div>
          <div className="font-display text-xl font-bold">
            {points.toLocaleString()} pts
          </div>

          {/* Improvement #2 — Level badge */}
          <div className="mt-1">
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
              {level} Member
            </span>
          </div>
        </div>
      </div>

      {/* Improvement #5 — Proper nextReward ternary with empty state */}
      {nextReward ? (
        <div className="w-full rounded-2xl bg-card px-4 py-2.5 shadow-soft hover:shadow-pop transition-all text-xs">
          <div className="flex justify-between mb-1">
            <span className="text-muted-foreground">Next unlock:</span>
            <span className="font-semibold text-primary">{nextReward.label}</span>
          </div>

          {/* Improvement #6 — Smoother progress bar animation */}
          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${nextReward.progressPct}%` }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className="h-full gradient-sun rounded-full"
            />
          </div>

          {/* Improvement #4 — Progress percentage row */}
          <div className="mt-2 flex justify-between text-[11px] text-muted-foreground">
            <span>{nextReward.pointsNeeded} pts left</span>
            <span className="font-semibold text-primary">
              {nextReward.progressPct}%
            </span>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl bg-leaf/40 p-3 text-center text-sm font-semibold text-primary">
          🎉 All rewards unlocked!
        </div>
      )}
    </motion.div>
  );
}