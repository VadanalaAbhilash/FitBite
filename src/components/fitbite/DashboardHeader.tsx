// ─── src/components/fitbite/DashboardHeader.tsx ──────────────────────────────
import { motion } from "framer-motion";
import { RewardChip } from "@/components/fitbite/RewardChip";
import type { NextReward } from "@/components/fitbite/RewardProgressCard";

interface Greeting {
  line1: string;
  line2: string;
}

interface Props {
  firstName:    string;
  greeting:     Greeting;
  healthScore:  number;
  rewardPoints: number;
  nextReward?:  NextReward | null;
  className?:   string;
}

export function DashboardHeader({
  firstName, greeting, healthScore, rewardPoints, nextReward, className = "",
}: Props) {
  // Improvement #4 — Loading skeleton when firstName is not yet available
  if (!firstName) {
    return (
      <section className="mx-auto max-w-7xl px-6 pb-6 pt-10">
        <div className="animate-pulse h-24 rounded-3xl bg-muted" />
      </section>
    );
  }

  return (
    <section className={`mx-auto max-w-7xl px-6 pb-6 pt-10 ${className}`}>
      {/* Improvement #1 — Animated header fade-in */}
      <motion.div
        initial={{ opacity: 0, y: -15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex flex-wrap items-end justify-between gap-4"
      >
        <div>
          <div className="text-sm font-medium text-muted-foreground">
            {greeting.line1}
          </div>

          {/* Improvement #2 — Fallback to "Guest" if firstName is empty */}
          <h1 className="font-display text-3xl font-bold md:text-4xl">
            {firstName || "Guest"} 👋
          </h1>

          <p className="mt-2 text-muted-foreground">
            {greeting.line2}{" "}

            {/* Improvement #3 — Health score badge */}
            <span className="ml-2 inline-flex rounded-full bg-primary/10 px-2 py-0.5 text-sm font-semibold text-primary">
              {healthScore}/100
            </span>
          </p>
        </div>

        <RewardChip points={rewardPoints} nextReward={nextReward} />
      </motion.div>
    </section>
  );
}