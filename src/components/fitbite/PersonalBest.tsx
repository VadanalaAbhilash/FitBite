// ─── src/components/fitbite/PersonalBest.tsx ─────────────────────────────────
import { motion } from "framer-motion";
import { Trophy, Footprints, Dumbbell, Flame, Droplets } from "lucide-react";
import type { PersonalBest as PBType } from "@/lib/fitness-data";

interface Props {
  best:       PBType;
  className?: string;
}

export function PersonalBest({ best, className = "" }: Props) {
  const records = [
    {
      icon:  Footprints,
      emoji: "🏆",
      label: "Highest Steps",
      value: best.highestSteps.toLocaleString(),
      unit:  "steps",
      grad:  "gradient-leaf",
    },
    {
      icon:  Dumbbell,
      emoji: "🏋️",
      label: "Longest Workout",
      value: String(best.longestWorkout),
      unit:  "min",
      grad:  "gradient-sun",
    },
    {
      icon:  Flame,
      emoji: "🔥",
      label: "Highest Calories Burned",
      value: best.highestBurn.toLocaleString(),
      unit:  "kcal",
      grad:  "gradient-leaf",
    },
    {
      icon:  Droplets,
      emoji: "💧",
      label: "Highest Water Intake",
      value:
best.highestWater
  ? (best.highestWater / 1000).toFixed(1)
  : "0",
      unit:  "L",
      grad:  "gradient-sun",
    },
  ];

  return (
    <motion.div
    whileHover={{
        y: -4,
        scale: 1.03,
    }}
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className={`rounded-3xl bg-card p-6 shadow-soft ${className}`}
    >
      <div className="flex items-center gap-2 mb-5">
        <Trophy className="h-5 w-5 text-amber-500" />
        <h3 className="font-display text-lg font-semibold">Personal Bests</h3>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {records.map(({ icon: Icon, emoji, label, value, unit, grad }, i) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.07 }}
            className="rounded-2xl bg-muted/50 p-4"
          >
            <span
              className={`grid h-9 w-9 place-items-center rounded-xl ${grad} text-primary-foreground mb-3`}
            >
              <Icon className="h-4 w-4" />
            </span>
            <div className="text-xs text-muted-foreground mb-1">{emoji} {label}</div>
            <div className="font-display text-xl font-bold leading-none">
  {Number(value) > 0 ? (
    <>
      {value}
      <span className="text-sm font-normal text-muted-foreground ml-1">
        {unit}
      </span>
    </>
  ) : (
    <span className="text-base text-muted-foreground">
      No record
    </span>
  )}
</div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}