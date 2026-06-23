// ─── lib/rewards.ts ───────────────────────────────────────────────────────────
// Reward-point calculation, coupon unlocking, and achievement badges.

export type HistoryEntry = {
  steps:            number;
  workout:          number;
  waterMl:          number;
  caloriesConsumed: number;
  date:             string;
};

// ─── Point calculation ────────────────────────────────────────────────────────

/** Points earned for a single activity log */
export function calcEarned(steps: number, waterMl: number, caloriesBurned: number): number {
  return (
    Math.floor(steps         / 100) * 1 +
    Math.floor(waterMl       / 100) * 2 +
    Math.floor(caloriesBurned / 100) * 3
  );
}

// ─── Coupons ──────────────────────────────────────────────────────────────────

export type Coupon = {
  code:     string;
  desc:     string;
  value:    number;         // 0 = free gift
  unlocked: boolean;
  used:     boolean;
  progress: number;         // 0–100 toward unlock
  hint:     string;         // what's needed to unlock
};

export function calcCoupons(history: HistoryEntry[], usedCoupons: string[]): Coupon[] {
  const last7        = history.slice(0, 7);
  const avgSteps7    = last7.length ? last7.reduce((s, e) => s + e.steps,  0) / last7.length : 0;
  const workoutDays  = history.filter((e) => e.workout  >= 20).length;
  const waterDays    = history.filter((e) => e.waterMl  >= 2500).length;
  const calGoalDays  = history.filter((e) => e.caloriesConsumed > 0 && e.caloriesConsumed <= 2100).length;

  return [
    {
      code:     "STEP5K",
      desc:     "7-day average ≥ 5,000 steps — 5% discount",
      value:    5,
      unlocked: avgSteps7   >= 5000,
      used:     usedCoupons.includes("STEP5K"),
      progress: Math.min(Math.round((avgSteps7   / 5000)  * 100), 100),
      hint:     `${Math.max(0, 5000 - Math.round(avgSteps7)).toLocaleString()} more avg steps needed`,
    },
    {
      code:     "STEP10K",
      desc:     "7-day average ≥ 10,000 steps — 15% discount",
      value:    15,
      unlocked: avgSteps7   >= 10000,
      used:     usedCoupons.includes("STEP10K"),
      progress: Math.min(Math.round((avgSteps7   / 10000) * 100), 100),
      hint:     `${Math.max(0, 10000 - Math.round(avgSteps7)).toLocaleString()} more avg steps needed`,
    },
    {
      code:     "STREAK7",
      desc:     "5+ workout days logged — free smoothie",
      value:    0,
      unlocked: workoutDays  >= 5,
      used:     usedCoupons.includes("STREAK7"),
      progress: Math.min(Math.round((workoutDays  / 5)   * 100), 100),
      hint:     `${Math.max(0, 5 - workoutDays)} more workout days needed`,
    },
    {
      code:     "HYDRATE",
      desc:     "Hit water goal (2.5 L) for 7+ days — 10% discount",
      value:    10,
      unlocked: waterDays    >= 7,
      used:     usedCoupons.includes("HYDRATE"),
      progress: Math.min(Math.round((waterDays    / 7)   * 100), 100),
      hint:     `${Math.max(0, 7 - waterDays)} more hydration days needed`,
    },
    {
      code:     "GOAL30",
      desc:     "Calorie goal met for 20+ days — 25% discount",
      value:    25,
      unlocked: calGoalDays  >= 20,
      used:     usedCoupons.includes("GOAL30"),
      progress: Math.min(Math.round((calGoalDays  / 20)  * 100), 100),
      hint:     `${Math.max(0, 20 - calGoalDays)} more calorie-goal days needed`,
    },
  ];
}

// ─── Next reward threshold ────────────────────────────────────────────────────

export type NextReward = { label: string; pointsNeeded: number; progressPct: number };

const REWARD_TIERS = [
  { pts: 100,  label: "5% Discount Coupon"  },
  { pts: 300,  label: "Free Smoothie"        },
  { pts: 600,  label: "10% Discount Coupon" },
  { pts: 1000, label: "Free Meal Voucher"   },
  { pts: 2000, label: "25% Mega Discount"   },
  { pts: 5000, label: "Premium Membership"  },
];

export function getNextReward(totalPoints: number): NextReward | null {
  const tier = REWARD_TIERS.find((t) => t.pts > totalPoints);
  if (!tier) return null;

  const prevTier  = REWARD_TIERS.findLast((t) => t.pts <= totalPoints)?.pts ?? 0;
  const range     = tier.pts - prevTier;
  const earned    = totalPoints - prevTier;
  const progressPct = Math.round((earned / range) * 100);

  return {
    label:        tier.label,
    pointsNeeded: tier.pts - totalPoints,
    progressPct,
  };
}

// ─── Achievement badges ───────────────────────────────────────────────────────

export type Badge = {
  id:       string;
  icon:     string;   // emoji
  name:     string;
  desc:     string;
  unlocked: boolean;
};

export function calcBadges(
  totalPoints:  number,
  streak:       number,
  history:      HistoryEntry[],
  waterDays:    number,
): Badge[] {
  const totalSteps   = history.reduce((s, e) => s + e.steps, 0);
  const workoutDays  = history.filter((e) => e.workout >= 20).length;

  return [
    { id: "first",     icon: "🏅", name: "First Workout",    desc: "Logged your first activity",           unlocked: history.length > 0        },
    { id: "water7",    icon: "💧", name: "Water Master",      desc: "Hit water goal 7 days",                unlocked: waterDays   >= 7           },
    { id: "steps100k", icon: "🥇", name: "100K Steps",        desc: "Logged 100,000 total steps",           unlocked: totalSteps  >= 100_000     },
    { id: "streak7",   icon: "🔥", name: "7-Day Streak",      desc: "Logged 7 days in a row",               unlocked: streak      >= 7           },
    { id: "pts1000",   icon: "🏆", name: "1,000 Points",      desc: "Earned 1,000 reward points",           unlocked: totalPoints >= 1000        },
    { id: "workout10", icon: "💪", name: "10 Workout Days",   desc: "Completed 10 workout days",            unlocked: workoutDays >= 10          },
    { id: "streak30",  icon: "🌟", name: "30-Day Streak",     desc: "Logged activity for 30 days straight", unlocked: streak      >= 30          },
    { id: "pts5000",   icon: "👑", name: "Elite",             desc: "Earned 5,000 reward points",           unlocked: totalPoints >= 5000        },
  ];
}