// ─── src/components/fitbite/AchievementCard.tsx ──────────────────────────────
import { motion } from "framer-motion";
import { Trophy } from "lucide-react";

export type Achievement = {
  id:       string;
  emoji:    string;
  name:     string;
  desc:     string;
  unlocked: boolean;
};

interface Props {
  achievements: Achievement[];
  className?:   string;
}

export function AchievementCard({ achievements, className = "" }: Props) {
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className={`rounded-3xl bg-card p-6 shadow-soft ${className}`}
    >
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <Trophy className="h-5 w-5 text-yellow-500" />
          <h3 className="font-display text-lg font-semibold">Achievements</h3>
        </div>
        <span className="rounded-full bg-zest/10 px-2.5 py-1 text-xs font-bold text-zest">
          {unlockedCount} / {achievements.length} unlocked
        </span>
      </div>

      {achievements.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <span className="text-4xl">🏅</span>
          <p className="mt-3 font-semibold">No achievements yet</p>
          <p className="text-sm text-muted-foreground">
            Complete workouts to unlock badges.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {achievements.map((a, i) => (
            <motion.div
              key={a.id}
              initial={{ opacity: 0, x: -8 }}
              whileInView={{ opacity: 1, x: 0 }}
              whileHover={{
                y: -3,
                scale: 1.02,
              }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.06 }}
              className={`flex items-center gap-3 rounded-2xl px-4 py-3 ${
                a.unlocked ? "bg-leaf/40" : "bg-muted/50 opacity-60"
              }`}
            >
              <span className="text-2xl shrink-0 leading-none">{a.emoji}</span>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-sm leading-none">{a.name}</div>
                <div className="text-xs text-muted-foreground mt-0.5">{a.desc}</div>
              </div>
              <span
                className={`shrink-0 text-xs font-bold ${
                  a.unlocked ? "text-primary" : "text-muted-foreground"
                }`}
              >
                {a.unlocked ? "🏆" : "🔒"}
              </span>
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
}

// ─── Default achievements factory ────────────────────────────────────────────

export function buildAchievements(opts: {
  totalLogs:     number;
  streak:        number;
  totalSteps:    number;
  totalPoints:   number;
  waterGoalDays: number;
  workoutDays:   number;
}): Achievement[] {
  return [
    {
      id:       "first_workout",
      emoji:    "🏅",
      name:     "First Workout",
      desc:     "Logged your first activity",
      unlocked: opts.totalLogs >= 1,
    },
    {
      id:       "streak_7",
      emoji:    "🔥",
      name:     "7-Day Streak",
      desc:     "Logged 7 days in a row",
      unlocked: opts.streak >= 7,
    },
    {
      id:       "steps_100k",
      emoji:    "🥇",
      name:     "100K Steps",
      desc:     "Accumulated 100,000 total steps",
      unlocked: opts.totalSteps >= 100_000,
    },
    {
      id:       "pts_1000",
      emoji:    "🏆",
      name:     "1,000 Points",
      desc:     "Earned 1,000 reward points",
      unlocked: opts.totalPoints >= 1_000,
    },
    {
      id:       "water_master",
      emoji:    "💧",
      name:     "Water Master",
      desc:     "Hit water goal 7+ days",
      unlocked: opts.waterGoalDays >= 7,
    },
    {
      id:       "workout_10",
      emoji:    "💪",
      name:     "10 Workout Days",
      desc:     "Completed 10 workout sessions",
      unlocked: opts.workoutDays >= 10,
    },
    {
      id:       "streak_30",
      emoji:    "🌟",
      name:     "30-Day Streak",
      desc:     "Logged 30 days in a row",
      unlocked: opts.streak >= 30,
    },
    {
      id:       "elite",
      emoji:    "👑",
      name:     "Elite",
      desc:     "Earned 5,000 reward points",
      unlocked: opts.totalPoints >= 5_000,
    },
  ];
}