// ─── src/lib/fitness-data.ts ──────────────────────────────────────────────────
// All shared fitness types, goal thresholds, and pure calculation helpers.
// No Supabase imports here — this file is UI-framework-agnostic.

// ─── Types ────────────────────────────────────────────────────────────────────

export type DayLog = {
  date:             string;   // "YYYY-MM-DD"
  day?:             string;   // "Mon" … "Sun"  ← optional so mappers aren't forced to compute it
  steps:            number;
  waterMl:          number;
  caloriesConsumed: number;
  caloriesBurned:   number;
  workoutMin:       number;
  activity:         string;
};

export type UserGoal =
  | "Weight Loss"
  | "Weight Gain"
  | "Muscle Building"
  | "Maintain Fitness"
  | "Diabetic Diet"
  | "High Protein"
  | string;

// ─── Goal thresholds ──────────────────────────────────────────────────────────

export const STEP_GOAL    = 10_000;
export const WATER_GOAL   = 2_500;   // ml
export const WORKOUT_GOAL = 45;      // minutes
export const BURN_GOAL    = 500;     // kcal

export function getCaloriesGoal(goal: UserGoal): number {
  switch (goal) {
    case "Weight Loss":     return 1_600;
    case "Muscle Building": return 2_800;
    case "Weight Gain":     return 3_000;
    default:                return 2_100;
  }
}

// ─── Health score ─────────────────────────────────────────────────────────────

export type HealthBreakdown = {
  total:    number;  // 0–100
  steps:    number;  // /30
  workout:  number;  // /25
  water:    number;  // /20
  calories: number;  // /15
  bmi:      number;  // /10
};

export function calcHealthScore(
  log: Pick<DayLog, "steps" | "waterMl" | "caloriesConsumed" | "workoutMin">,
  bmi: number | null,
  caloriesGoal: number,
): HealthBreakdown {
  const steps    = Math.round(Math.min(log.steps      / STEP_GOAL,    1) * 30);
  const workout  = Math.round(Math.min(log.workoutMin / WORKOUT_GOAL, 1) * 25);
  const water    = Math.round(Math.min(log.waterMl    / WATER_GOAL,   1) * 20);
  const calOk    = log.caloriesConsumed > 0 &&
                   log.caloriesConsumed >= caloriesGoal * 0.7 &&
                   log.caloriesConsumed <= caloriesGoal * 1.15;
  const calories = calOk ? 15 : log.caloriesConsumed > 0 ? 7 : 0;
  const bmiScore = !bmi         ? 5
                 : bmi >= 18.5 && bmi < 25 ? 10
                 : bmi >= 25   && bmi < 30 ? 6
                 : 4;
  const total    = Math.min(steps + workout + water + calories + bmiScore, 100);
  return { total, steps, workout, water, calories, bmi: bmiScore };
}

export function healthScoreLabel(score: number): string {
  if (score >= 88) return "Excellent 🏆";
  if (score >= 72) return "Great 💪";
  if (score >= 55) return "Good 👍";
  if (score >= 35) return "Fair — keep going!";
  return "Getting started 🌱";
}

// ─── Streak ───────────────────────────────────────────────────────────────────

export function calcStreak(logs: { date: string }[]): number {
  if (!logs.length) return 0;
  const unique = [...new Set(logs.map((l) => l.date.split("T")[0]))].sort(
    (a, b) => (a < b ? 1 : -1),
  );
  const todayStr     = fmtDate(new Date());
  const yesterdayStr = fmtDate(offsetDate(new Date(), -1));
  if (unique[0] !== todayStr && unique[0] !== yesterdayStr) return 0;
  let streak = 1;
  for (let i = 1; i < unique.length; i++) {
    if (unique[i] === fmtDate(offsetDate(parseDate(unique[i - 1]), -1))) streak++;
    else break;
  }
  return streak;
}

// ─── Weekly summary ───────────────────────────────────────────────────────────

export type WeeklySummary = {
  stepGoalDays:     number;
  waterGoalDays:    number;
  workoutGoalDays:  number;
  caloriesGoalDays: number;
  streak:           number;
  totalDays:        number;
};

export function calcWeeklySummary(logs: DayLog[], caloriesGoal: number): WeeklySummary {
  return {
    stepGoalDays:     logs.filter((l) => l.steps            >= STEP_GOAL).length,
    waterGoalDays:    logs.filter((l) => l.waterMl          >= WATER_GOAL).length,
    workoutGoalDays:  logs.filter((l) => l.workoutMin       >= WORKOUT_GOAL).length,
    caloriesGoalDays: logs.filter((l) => l.caloriesConsumed <= caloriesGoal && l.caloriesConsumed > 0).length,
    streak:           calcStreak(logs),
    totalDays:        logs.length,
  };
}

// ─── Personal bests ───────────────────────────────────────────────────────────

export type PersonalBest = {
  highestSteps:   number;
  longestWorkout: number;
  highestBurn:    number;
  highestWater:   number;
};

export function calcPersonalBest(logs: DayLog[]): PersonalBest {
  if (!logs.length) return { highestSteps: 0, longestWorkout: 0, highestBurn: 0, highestWater: 0 };
  return {
    highestSteps:   Math.max(...logs.map((l) => l.steps)),
    longestWorkout: Math.max(...logs.map((l) => l.workoutMin)),
    highestBurn:    Math.max(...logs.map((l) => l.caloriesBurned)),
    highestWater:   Math.max(...logs.map((l) => l.waterMl)),
  };
}

// ─── Monthly summary ──────────────────────────────────────────────────────────

export type MonthlySummary = {
  totalSteps:      number;
  totalCalsBurned: number;
  totalWorkoutMin: number;
  totalWaterMl:    number;
  activeDays:      number;
};

export function calcMonthlySummary(logs: DayLog[]): MonthlySummary {
  return {
    totalSteps:      logs.reduce((s, l) => s + l.steps, 0),
    totalCalsBurned: logs.reduce((s, l) => s + l.caloriesBurned, 0),
    totalWorkoutMin: logs.reduce((s, l) => s + l.workoutMin, 0),
    totalWaterMl:    logs.reduce((s, l) => s + l.waterMl, 0),
    activeDays:      logs.filter((l) => l.steps > 0 || l.workoutMin > 0).length,
  };
}

// ─── Greeting ─────────────────────────────────────────────────────────────────

export function getGreeting(firstName: string): { line1: string; line2: string } {
  const h = new Date().getHours();
  if (h < 12) return { line1: "Good Morning 🌅", line2: `Ready for today's workout, ${firstName}?` };
  if (h < 17) return { line1: "Good Afternoon ☀️", line2: `Keep moving — halfway there, ${firstName}!` };
  return        { line1: "Good Evening 🌙",  line2: `Great work today, ${firstName}. Stay hydrated!` };
}

// ─── Next reward milestone ────────────────────────────────────────────────────

const TIERS = [
  { pts: 100,  label: "5% Discount Coupon"  },
  { pts: 300,  label: "Free Smoothie"       },
  { pts: 600,  label: "10% Discount Coupon" },
  { pts: 1000, label: "Free Meal Voucher"   },
  { pts: 2000, label: "25% Mega Discount"   },
  { pts: 5000, label: "Premium Membership"  },
];

export type NextReward = { label: string; pointsNeeded: number; progressPct: number };

export function getNextReward(totalPoints: number): NextReward | null {
  const tier = TIERS.find((t) => t.pts > totalPoints);
  if (!tier) return null;

  // Using reverse().find() instead of findLast() — findLast requires the
  // ES2023 lib target, which this project's tsconfig doesn't include.
  const previousTier = [...TIERS]
    .reverse()
    .find((t) => t.pts <= totalPoints);

  const prev  = previousTier?.pts ?? 0;
  const range = tier.pts - prev;

  return {
    label:        tier.label,
    pointsNeeded: tier.pts - totalPoints,
    progressPct:  Math.round(((totalPoints - prev) / range) * 100),
  };
}

// ─── Insights ────────────────────────────────────────────────────────────────

export type Insight = {
  icon: string;
  text: string;
  kind: "success" | "warning" | "info" | "fire";
};

export function generateInsights(
  log: DayLog,
  caloriesGoal: number,
  streak: number,
  healthScore: number,
): Insight[] {
  const ins: Insight[] = [];

  // Steps
  const stepsLeft = STEP_GOAL - log.steps;
  if (log.steps >= STEP_GOAL)
    ins.push({ icon: "✅", text: "Step goal achieved! Great job staying active today.", kind: "success" });
  else if (stepsLeft <= 2000)
    ins.push({ icon: "👟", text: `Almost there — only ${stepsLeft.toLocaleString()} more steps to go!`, kind: "info" });
  else
    ins.push({ icon: "⚠️", text: `Walk ${stepsLeft.toLocaleString()} more steps to reach your daily goal.`, kind: "warning" });

  // Water
  const waterLeft = WATER_GOAL - log.waterMl;
  if (log.waterMl >= WATER_GOAL)
    ins.push({ icon: "💧", text: "Hydration goal complete — your body thanks you!", kind: "success" });
  else
    ins.push({ icon: "💧", text: `Drink ${waterLeft} ml more water to stay fully hydrated.`, kind: "warning" });

  // Workout
  if (log.workoutMin >= WORKOUT_GOAL)
    ins.push({ icon: "🏋️", text: "Workout goal crushed! Your consistency is building strength.", kind: "success" });
  else if (log.workoutMin === 0)
    ins.push({ icon: "⚠️", text: "No workout logged yet. Even a 20-minute walk counts!", kind: "warning" });
  else
    ins.push({ icon: "💪", text: `Good effort — ${WORKOUT_GOAL - log.workoutMin} more workout minutes would be ideal.`, kind: "info" });

  // Calories
  if (log.caloriesConsumed > 0 && log.caloriesConsumed <= caloriesGoal)
    ins.push({ icon: "🥗", text: "Excellent calorie balance — eating right for your goal.", kind: "success" });
  else if (log.caloriesConsumed > caloriesGoal)
    ins.push({ icon: "🍽️", text: "Calorie intake is a little high. Try a lighter dinner to balance.", kind: "warning" });

  // Burn
  if (log.caloriesBurned >= 400)
    ins.push({ icon: "🔥", text: `Strong burn — ${log.caloriesBurned} kcal torched. Consistency is paying off!`, kind: "fire" });

  // Streak
  if (streak >= 7)
    ins.push({ icon: "🔥", text: `${streak}-day streak — you're unstoppable! Don't break the chain.`, kind: "fire" });
  else if (streak >= 3)
    ins.push({ icon: "🔥", text: `${streak}-day streak and counting. Keep the momentum going!`, kind: "fire" });

  // Score
  if (healthScore >= 85)
    ins.push({ icon: "🏆", text: `Health score ${healthScore}/100 — elite performance today!`, kind: "success" });

  return ins.slice(0, 4);
}

// ─── Private date helpers ─────────────────────────────────────────────────────

function fmtDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function offsetDate(d: Date, days: number): Date {
  const r = new Date(d); r.setDate(r.getDate() + days); return r;
}
function parseDate(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}