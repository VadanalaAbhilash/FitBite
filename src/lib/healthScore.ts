// ─── lib/healthScore.ts ───────────────────────────────────────────────────────
// Computes a weighted Health Score (0–100) from daily fitness metrics.

export type HealthInput = {
  steps:            number;
  workoutMinutes:   number;
  waterMl:          number;
  caloriesConsumed: number;
  bmi?:             number | null;
};

export type HealthBreakdown = {
  total:    number;
  steps:    number;   // 0–30
  workout:  number;   // 0–25
  water:    number;   // 0–20
  calories: number;   // 0–15
  bmi:      number;   // 0–10
};

const STEP_GOAL    = 10_000;
const WORKOUT_GOAL = 45;      // minutes
const WATER_GOAL   = 2_500;   // ml
const CAL_MIN      = 1_200;
const CAL_MAX      = 2_300;

export function calcHealthScore(input: HealthInput): HealthBreakdown {
  const steps    = Math.round(Math.min(input.steps          / STEP_GOAL,    1) * 30);
  const workout  = Math.round(Math.min(input.workoutMinutes / WORKOUT_GOAL, 1) * 25);
  const water    = Math.round(Math.min(input.waterMl        / WATER_GOAL,   1) * 20);

  const calOk    = input.caloriesConsumed >= CAL_MIN && input.caloriesConsumed <= CAL_MAX;
  const calories = calOk ? 15 : input.caloriesConsumed > 0 ? 7 : 0;

  const bmiScore = (() => {
    if (!input.bmi) return 5;               // no data → half credit
    const b = input.bmi;
    if (b >= 18.5 && b < 25) return 10;    // Normal
    if (b >= 25   && b < 30) return 6;     // Overweight
    if (b < 18.5)             return 6;    // Underweight
    return 2;                               // Obese
  })();

  const total = steps + workout + water + calories + bmiScore;

  return { total: Math.min(total, 100), steps, workout, water, calories, bmi: bmiScore };
}

/** Human-readable label for a health score */
export function scoreLabel(score: number): string {
  if (score >= 90) return "Excellent 🏆";
  if (score >= 75) return "Great 💪";
  if (score >= 55) return "Good 👍";
  if (score >= 35) return "Fair — keep going!";
  return "Getting started 🌱";
}