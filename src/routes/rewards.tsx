import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Trophy, Sparkles, Droplets, Beef, BadgePercent,
  Lock, Flame, CheckCircle2, Star, TrendingUp,
} from "lucide-react";
import { Layout } from "@/components/fitbite/Layout";
import { ProtectedRoute } from "@/components/fitbite/ProtectedRoute";
import { badges } from "@/lib/data";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/rewards")({
  component: Rewards,
  head: () => ({ meta: [{ title: "Rewards — FitBite" }] }),
});

const iconMap = { Sparkles, Droplets, Beef, Trophy };

type FitnessLog = {
  steps: number; workout: number; water: number;
  calories_consumed: number; date: string;
};

type HistoryEntry = {
  steps: number; workout: number; waterMl: number; caloriesConsumed: number;
};

type Coupon = {
  code: string; desc: string; value: number; unlocked: boolean; used: boolean;
};

function calcCoupons(history: HistoryEntry[], usedCoupons: string[]): Coupon[] {
  const last7         = history.slice(0, 7);
  const avgSteps7     = last7.length ? last7.reduce((s, e) => s + e.steps, 0) / last7.length : 0;
  const workoutDays   = history.filter((e) => e.workout        >= 20).length;
  const waterGoalDays = history.filter((e) => e.waterMl        >= 2500).length;
  const calGoalDays   = history.filter((e) => e.caloriesConsumed > 0 && e.caloriesConsumed <= 2100).length;

  return [
    { code: "STEP5K",  desc: "7-day avg ≥ 5,000 steps — 5% off",      value: 5,  unlocked: avgSteps7 >= 5000,   used: usedCoupons.includes("STEP5K")  },
    { code: "STEP10K", desc: "7-day avg ≥ 10,000 steps — 15% off",     value: 15, unlocked: avgSteps7 >= 10000,  used: usedCoupons.includes("STEP10K") },
    { code: "STREAK7", desc: "5+ workout days logged — free smoothie",  value: 0,  unlocked: workoutDays >= 5,    used: usedCoupons.includes("STREAK7") },
    { code: "HYDRATE", desc: "Hit water goal 7+ days — 10% off",       value: 10, unlocked: waterGoalDays >= 7,  used: usedCoupons.includes("HYDRATE") },
    { code: "GOAL30",  desc: "Calorie goal 20+ days — 25% off",        value: 25, unlocked: calGoalDays >= 20,   used: usedCoupons.includes("GOAL30")  },
  ];
}

function Rewards() {
  const [rewardPoints, setRewardPoints] = useState(0);
  const [history,      setHistory]      = useState<HistoryEntry[]>([]);
  const [usedCoupons,  setUsedCoupons]  = useState<string[]>([]);
  const [loading,      setLoading]      = useState(true);

  const userId: string | null = (() => {
    try { return JSON.parse(localStorage.getItem("fitbiteUser") || "{}").id ?? null; }
    catch { return null; }
  })();

  useEffect(() => {
    async function load() {
      setLoading(true);

      if (userId) {
        const { data: rewardRow } = await supabase
          .from("rewards")
          .select("total_points, used_coupons")
          .eq("user_id", userId)
          .maybeSingle();

        if (rewardRow) {
          setRewardPoints(rewardRow.total_points ?? 0);
          setUsedCoupons(rewardRow.used_coupons  ?? []);
        } else {
          setRewardPoints(Number(localStorage.getItem("fitbitePoints") || 0));
        }
      } else {
        setRewardPoints(Number(localStorage.getItem("fitbitePoints") || 0));
      }

      const { data: logs } = await supabase
        .from("fitness_logs")
        .select("steps, workout, water, calories_consumed, date")
        .eq("user_id", userId)
        .order("date", { ascending: false });

      if (logs) {
        setHistory((logs as FitnessLog[]).map((e) => ({
          steps:            e.steps,
          workout:          e.workout,
          waterMl:          e.water,
          caloriesConsumed: e.calories_consumed,
        })));
      }

      setLoading(false);
    }
    load();
  }, []);

  async function handleUseCoupon(code: string) {
    const next = [...usedCoupons, code];
    setUsedCoupons(next);
    if (userId) {
      await supabase
        .from("rewards")
        .update({ used_coupons: next })
        .eq("user_id", userId);
    }
  }

  const coupons       = calcCoupons(history, usedCoupons);
  const unlockedCount = coupons.filter((c) => c.unlocked && !c.used).length;

  const workoutStreak = (() => {
    let s = 0;
    for (const e of history) { if (e.workout >= 20) s++; else break; }
    return s;
  })();
  const waterGoalDays = history.filter((e) => e.waterMl >= 2500).length;

  const dynamicBadges = [
    { ...badges[0], unlocked: rewardPoints > 0        },
    { ...badges[1], unlocked: waterGoalDays >= 7       },
    { ...badges[2], unlocked: (history[0]?.steps ?? 0) >= 10000 },
    { ...badges[3], unlocked: workoutStreak >= 7       },
  ];

  const leaderboard = [
    { n: "Priya R.",  pts: 2840 },
    { n: "Marcus T.", pts: 2410 },
    { n: "Sam O.",    pts: 1102 },
    { n: "Linh D.",   pts: 980  },
    { n: "You",       pts: rewardPoints, you: true },
  ].sort((a, b) => b.pts - a.pts);

  if (loading) {
    return (
      <ProtectedRoute>
        <Layout>
          <div className="flex h-96 items-center justify-center text-sm text-muted-foreground">
            Loading rewards…
          </div>
        </Layout>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <Layout>
        <section className="border-b border-border/60 bg-leaf/40">
          <div className="mx-auto max-w-7xl px-6 py-14">
            <div className="inline-flex items-center gap-2 rounded-full bg-card px-3 py-1.5 text-xs font-semibold shadow-soft">
              <Trophy className="h-3.5 w-3.5 text-zest" /> Reward Center
            </div>
            <h1 className="mt-4 font-display text-4xl font-bold tracking-tight md:text-5xl">
              You've earned{" "}
              <span className="text-gradient-leaf">{rewardPoints.toLocaleString()} points</span>
            </h1>
            <p className="mt-3 max-w-xl text-muted-foreground">
              Walk, work out, drink water and eat healthy to unlock badges and discount coupons.
              {unlockedCount > 0 && (
                <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                  <Star className="h-3 w-3" /> {unlockedCount} coupon{unlockedCount !== 1 ? "s" : ""} ready
                </span>
              )}
            </p>
          </div>
        </section>

        {/* Summary */}
        <section className="mx-auto max-w-7xl px-6 py-8">
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { icon: TrendingUp,   label: "Total Points",     value: rewardPoints.toLocaleString(),                                         tone: "gradient-leaf" },
              { icon: BadgePercent, label: "Coupons Unlocked", value: `${coupons.filter((c) => c.unlocked).length} / ${coupons.length}`,     tone: "gradient-sun"  },
              { icon: Trophy,       label: "Badges Earned",    value: `${dynamicBadges.filter((b) => b.unlocked).length} / ${dynamicBadges.length}`, tone: "gradient-leaf" },
            ].map((s) => (
              <div key={s.label} className="flex items-center gap-4 rounded-3xl bg-card p-5 shadow-soft">
                <span className={`grid h-12 w-12 place-items-center rounded-2xl ${s.tone} text-primary-foreground`}>
                  <s.icon className="h-6 w-6" />
                </span>
                <div>
                  <div className="text-xs text-muted-foreground">{s.label}</div>
                  <div className="font-display text-2xl font-bold">{s.value}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Coupons */}
        <section className="mx-auto max-w-7xl px-6 pb-10">
          <div className="mb-6 flex items-center gap-2">
            <BadgePercent className="h-5 w-5 text-primary" />
            <h2 className="font-display text-xl font-semibold">Your Coupons</h2>
            <span className="text-sm text-muted-foreground">— earned by hitting fitness goals</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {coupons.map((c, i) => (
              <motion.div
                key={c.code}
                initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }} transition={{ delay: i * 0.06 }}
                className={`relative overflow-hidden rounded-3xl p-5 shadow-soft ${
                  c.used ? "bg-muted opacity-60" : c.unlocked ? "bg-card ring-1 ring-primary/20" : "bg-muted"
                }`}
              >
                <div className="absolute right-4 top-4">
                  {c.used ? <CheckCircle2 className="h-4 w-4 text-primary" />
                    : !c.unlocked ? <Lock className="h-4 w-4 text-muted-foreground" /> : null}
                </div>
                <div className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${
                  c.used    ? "bg-muted-foreground/20 text-muted-foreground"
                    : c.unlocked ? "gradient-sun text-zest-foreground"
                    : "bg-background text-muted-foreground"
                }`}>
                  {c.value ? `${c.value}% OFF` : "FREE GIFT"}
                </div>
                <div className="mt-4 font-display text-lg font-bold tracking-wider">{c.code}</div>
                <p className="mt-1 text-sm text-muted-foreground">{c.desc}</p>
                {c.unlocked && !c.used && (
                  <button
                    onClick={() => handleUseCoupon(c.code)}
                    className="mt-4 inline-flex rounded-full bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground transition-transform hover:scale-[1.02]"
                  >
                    Use Coupon
                  </button>
                )}
                {c.used      && <div className="mt-4 text-xs font-semibold text-muted-foreground">Used ✓</div>}
                {!c.unlocked && !c.used && <div className="mt-4 text-xs font-semibold text-muted-foreground">Keep going to unlock</div>}
              </motion.div>
            ))}
          </div>
        </section>

        {/* Badges */}
        <section className="mx-auto max-w-7xl px-6 pb-20">
          <div className="mb-6 flex items-center gap-2">
            <Trophy className="h-5 w-5 text-zest" />
            <h2 className="font-display text-xl font-semibold">Achievement Badges</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {dynamicBadges.map((b, i) => {
              const Icon = iconMap[b.icon as keyof typeof iconMap] ?? Sparkles;
              return (
                <motion.div
                  key={b.id}
                  initial={{ opacity: 0, scale: 0.95 }} whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }} transition={{ delay: i * 0.07 }}
                  className={`rounded-3xl p-5 text-center shadow-soft ${b.unlocked ? "bg-card" : "bg-muted opacity-70"}`}
                >
                  <span className={`mx-auto grid h-14 w-14 place-items-center rounded-2xl ${b.unlocked ? "gradient-leaf text-primary-foreground" : "bg-background text-muted-foreground"}`}>
                    <Icon className="h-7 w-7" />
                  </span>
                  <div className="mt-3 font-display text-base font-bold">{b.name}</div>
                  <p className="mt-1 text-xs text-muted-foreground">{b.desc}</p>
                  <div className={`mt-3 text-xs font-semibold ${b.unlocked ? "text-primary" : "text-muted-foreground"}`}>
                    {b.unlocked ? "✓ Unlocked" : "Locked"}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* Leaderboard */}
        <section className="mx-auto max-w-7xl px-6 pb-24">
          <div className="rounded-3xl bg-card p-6 shadow-soft">
            <div className="mb-4 flex items-center gap-2">
              <Flame className="h-5 w-5 text-zest" />
              <h2 className="font-display text-xl font-semibold">Leaderboard — This Week</h2>
            </div>
            <ol className="space-y-2">
              {leaderboard.map((u, i) => (
                <li
                  key={u.n}
                  className={`flex items-center justify-between rounded-2xl px-4 py-3 ${"you" in u && u.you ? "bg-leaf/60" : "bg-background"}`}
                >
                  <div className="flex items-center gap-3">
                    <span className={`grid h-8 w-8 place-items-center rounded-full font-display font-bold ${i < 3 ? "gradient-sun text-zest-foreground" : "bg-secondary"}`}>
                      {i + 1}
                    </span>
                    <span className={`font-medium ${"you" in u && u.you ? "text-primary" : ""}`}>{u.n}</span>
                  </div>
                  <span className="font-display font-bold">{u.pts.toLocaleString()} pts</span>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </Layout>
    </ProtectedRoute>
  );
}