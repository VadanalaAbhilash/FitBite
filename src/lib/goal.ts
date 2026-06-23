// ─── lib/goal.ts ──────────────────────────────────────────────────────────────
// Goal thresholds, progress calculation, and dynamic recommendations.

export type UserGoal =
  | "Weight Loss"
  | "Weight Gain"
  | "Muscle Building"
  | "Maintain Fitness"
  | "Diabetic Diet"
  | "High Protein"
  | string;

// ─── Goal thresholds ──────────────────────────────────────────────────────────

export function getGoalTargets(goal: UserGoal) {
  switch (goal) {
    case "Weight Loss":
      return { steps: 12_000, waterMl: 3_000, caloriesIn: 1_500, workoutMin: 45 };
    case "Muscle Building":
      return { steps: 8_000,  waterMl: 3_000, caloriesIn: 2_800, workoutMin: 60 };
    case "Weight Gain":
      return { steps: 6_000,  waterMl: 2_500, caloriesIn: 3_000, workoutMin: 30 };
    case "Diabetic Diet":
      return { steps: 10_000, waterMl: 2_500, caloriesIn: 1_800, workoutMin: 40 };
    case "High Protein":
      return { steps: 8_000,  waterMl: 2_500, caloriesIn: 2_200, workoutMin: 45 };
    default:                                   // Maintain Fitness or unknown
      return { steps: 10_000, waterMl: 2_500, caloriesIn: 2_100, workoutMin: 30 };
  }
}

// ─── Progress percentage (capped 0–100) ──────────────────────────────────────

export function pct(value: number, target: number): number {
  if (target === 0) return 0;
  return Math.min(Math.round((value / target) * 100), 100);
}

// ─── Dynamic recommendations ─────────────────────────────────────────────────

export type Recommendation = { emoji: string; label: string; detail: string };

export function getRecommendations(
  goal:    UserGoal,
  steps:   number,
  waterMl: number,
  workoutMin: number
): Recommendation[] {
  const targets = getGoalTargets(goal);
  const recs: Recommendation[] = [];

  const stepsLeft   = Math.max(0, targets.steps      - steps);
  const waterLeft   = Math.max(0, targets.waterMl    - waterMl);
  const workoutLeft = Math.max(0, targets.workoutMin - workoutMin);

  if (stepsLeft > 0)
    recs.push({ emoji: "🚶", label: "Walk more",      detail: `${stepsLeft.toLocaleString()} steps remaining` });
  if (waterLeft > 0)
    recs.push({ emoji: "💧", label: "Drink water",    detail: `${waterLeft} ml remaining` });
  if (workoutLeft > 0)
    recs.push({ emoji: "🏋️", label: "Keep working out", detail: `${workoutLeft} min remaining` });

  // Goal-specific advice
  if (goal === "Weight Loss" && recs.length < 3)
    recs.push({ emoji: "🥗", label: "Eat light",      detail: "Opt for a low-calorie dinner" });
  if (goal === "Muscle Building" && recs.length < 3)
    recs.push({ emoji: "🍗", label: "Protein intake", detail: "Have a high-protein meal" });
  if (goal === "Diabetic Diet" && recs.length < 3)
    recs.push({ emoji: "🥦", label: "Low GI foods",   detail: "Avoid refined carbs tonight" });

  // Always add sleep
  if (recs.length < 4)
    recs.push({ emoji: "😴", label: "Sleep well",     detail: "Aim for 7–8 hours" });

  return recs.slice(0, 4);
}

// ─── Motivational greeting ────────────────────────────────────────────────────

export function getGreeting(name: string): { line1: string; line2: string } {
  const hour = new Date().getHours();
  if (hour < 12)
    return { line1: `Good Morning 🌅`, line2: `Ready for today's workout, ${name}?` };
  if (hour < 17)
    return { line1: `Good Afternoon ☀️`, line2: `Keep moving — you're halfway there, ${name}!` };
  return   { line1: `Good Evening 🌙`,  line2: `Great work today, ${name}. Don't forget to hydrate!` };
}