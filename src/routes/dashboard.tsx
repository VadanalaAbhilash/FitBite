// ─── src/routes/dashboard.tsx ────────────────────────────────────────────────
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  Activity, Flame, Footprints, Droplets,
  Heart, TrendingUp, Salad, ArrowRight,
  Plus, Trophy, Zap, Calculator, Gift,
  BarChart2, CalendarCheck, Dumbbell,
  Target, Clock, Lightbulb, PieChart,
} from "lucide-react";
import { motion } from "framer-motion";
import { Layout }       from "@/components/fitbite/Layout";
import { ProtectedRoute } from "@/components/fitbite/ProtectedRoute";
import { StatCard }     from "@/components/fitbite/StatCard";
import { FoodCard }     from "@/components/fitbite/FoodCard";
import { foods }        from "@/lib/data";
import { supabase }     from "@/lib/supabase";
import {
  STEP_GOAL, WATER_GOAL, WORKOUT_GOAL,
  getCaloriesGoal, calcHealthScore, calcWeeklySummary,
  calcPersonalBest, calcMonthlySummary,
  getNextReward, getGreeting, generateInsights, calcStreak,
  type DayLog, type HealthBreakdown, type WeeklySummary,
  type PersonalBest as PBType, type MonthlySummary as MSType,
  type NextReward, type Insight,
  healthScoreLabel,
} from "@/lib/fitness-data";

export const Route = createFileRoute("/dashboard")({
  component: Dashboard,
  head: () => ({ meta: [{ title: "Dashboard — FitBite" }] }),
});

// ─── Supabase row types ───────────────────────────────────────────────────────

interface UserRow {
  id:        string;
  name:      string | null;
  goal:      string | null;
  height_cm: number | null;
  weight_kg: number | null;
}

interface FitnessLogRow {
  log_date:          string;
  steps:             number | null;
  water:             number | null;
  calories_consumed: number | null;
  calories_burned:   number | null;
  workout:           number | null;
  activity:          string | null;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function todayIso(): string {
  const d   = new Date();
  const y   = d.getFullYear();
  const m   = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function weekdayLabel(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en", { weekday: "short" });
}

function pct(value: number, goal: number): number {
  return Math.min(Math.round((value / goal) * 100), 100);
}

function mapLog(row: FitnessLogRow): DayLog {
  return {
    date:             row.log_date,
    day:              weekdayLabel(row.log_date),
    steps:            row.steps            ?? 0,
    waterMl:          row.water            ?? 0,
    caloriesConsumed: row.calories_consumed ?? 0,
    caloriesBurned:   row.calories_burned   ?? 0,
    workoutMin:       row.workout           ?? 0,
    activity:         row.activity          ?? "Rest day",
  };
}

const EMPTY_LOG: DayLog = {
  date: todayIso(), day: weekdayLabel(todayIso()),
  steps: 0, waterMl: 0, caloriesConsumed: 0,
  caloriesBurned: 0, workoutMin: 0, activity: "Rest day",
};

function getStoredUserId(): string | null {
  try {
    const raw = localStorage.getItem("fitbiteUser");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return typeof parsed?.id === "string" ? parsed.id : null;
  } catch { return null; }
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function Sk({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-3xl bg-muted ${className}`} />;
}

function DashboardSkeleton() {
  return (
    <Layout>
      <div className="mx-auto max-w-7xl px-6 pt-10 pb-6 space-y-6">
        <Sk className="h-24" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[1,2,3,4].map((k) => <Sk key={k} className="h-28" />)}
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          <Sk className="h-60" /><Sk className="h-60" />
        </div>
        <div className="grid gap-5 lg:grid-cols-3">
          {[1,2,3].map((k) => <Sk key={k} className="h-40" />)}
        </div>
      </div>
    </Layout>
  );
}

function DashboardError({ msg, onRetry }: { msg: string; onRetry: () => void }) {
  return (
    <Layout>
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-4 px-6 py-24 text-center">
        <span className="text-4xl">⚠️</span>
        <h2 className="font-display text-xl font-semibold">Couldn't load your dashboard</h2>
        <p className="max-w-sm text-sm text-muted-foreground">{msg}</p>
        <button
          onClick={onRetry}
          className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground transition-transform hover:scale-[1.03]"
        >
          Try again
        </button>
      </div>
    </Layout>
  );
}

// ─── Small reusable UI pieces ─────────────────────────────────────────────────

function SectionTitle({
  icon: Icon, title, className = "",
}: { icon: typeof Activity; title: string; className?: string }) {
  return (
    <div className={`flex items-center gap-2 mb-5 ${className}`}>
      <Icon className="h-5 w-5 text-primary" />
      <h3 className="font-display text-lg font-semibold">{title}</h3>
    </div>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────

function Dashboard() {
  const navigate = useNavigate();

  const [weekLogs, setWeekLogs] = useState<DayLog[]>([]);
  const [user, setUser]         = useState<{ name: string; goal: string; bmi: number; heightCm: number; rewardPoints: number } | null>(null);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState<string | null>(null);

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function load() {
    setLoading(true); setError(null);
    try {
      const userId = getStoredUserId();
      if (!userId) { navigate({ to: "/login" }); return; }

      const [
        { data: userRow, error: uErr },
        { data: logRows, error: lErr },
        { data: rewardRow },
      ] = await Promise.all([
        supabase.from("users").select("id,name,goal,height_cm,weight_kg").eq("id", userId).maybeSingle(),
        supabase.from("fitness_logs").select("log_date,steps,water,calories_consumed,calories_burned,workout,activity")
          .eq("user_id", userId).order("log_date", { ascending: false }).limit(30),
        supabase.from("rewards").select("total_points").eq("user_id", userId).maybeSingle(),
      ]);

      if (uErr) throw uErr;
      if (lErr) throw lErr;
      if (!userRow) { localStorage.removeItem("fitbiteUser"); navigate({ to: "/login" }); return; }

      const ur = userRow as UserRow;
      const heightM = (ur.height_cm ?? 170) / 100;
      const bmi = ur.weight_kg ? ur.weight_kg / (heightM * heightM) : 22;
      const totalPoints = (rewardRow as { total_points: number | null } | null)?.total_points ?? 0;

      setUser({
        name:         ur.name         ?? "User",
        goal:         ur.goal         ?? "Weight Loss",
        bmi:          Math.round(bmi * 10) / 10,
        heightCm:     ur.height_cm    ?? 170,
        rewardPoints: totalPoints,
      });
      setWeekLogs(((logRows ?? []) as FitnessLogRow[]).map(mapLog));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  // ── Derived values (all memoised) ─────────────────────────────────────────

  const todayLog = useMemo<DayLog>(() => {
    const t = todayIso();
    return weekLogs.find((l) => l.date === t) ?? EMPTY_LOG;
  }, [weekLogs]);

  const caloriesGoal   = useMemo(() => getCaloriesGoal(user?.goal ?? "Weight Loss"), [user?.goal]);
  const healthBreakdown = useMemo(() => calcHealthScore(todayLog, user?.bmi ?? 22, caloriesGoal), [todayLog, user?.bmi, caloriesGoal]);
  const streak         = useMemo(() => calcStreak(weekLogs), [weekLogs]);
  const weeklySummary  = useMemo(() => calcWeeklySummary(weekLogs, caloriesGoal), [weekLogs, caloriesGoal]);
  const personalBest   = useMemo(() => calcPersonalBest(weekLogs), [weekLogs]);
  const monthSummary   = useMemo(() => calcMonthlySummary(weekLogs), [weekLogs]);
  const nextReward     = useMemo(() => getNextReward(user?.rewardPoints ?? 0), [user?.rewardPoints]);
  const greeting       = useMemo(() => getGreeting(user?.name?.split(" ")[0] ?? "there"), [user?.name]);
  const insights       = useMemo(() => generateInsights(todayLog, caloriesGoal, streak, healthBreakdown.total), [todayLog, caloriesGoal, streak, healthBreakdown.total]);
  const monthLabel     = useMemo(() => new Date().toLocaleDateString("en", { month: "long", year: "numeric" }), []);

  const heightM  = (user?.heightCm ?? 170) / 100;
  const idealMin = Math.round(18.5 * heightM * heightM);
  const idealMax = Math.round(24.9 * heightM * heightM);

  const goals = useMemo(() => [
    { label: "Steps",    value: `${todayLog.steps.toLocaleString()} / ${STEP_GOAL.toLocaleString()}`,   p: pct(todayLog.steps, STEP_GOAL) },
    { label: "Water",    value: `${(todayLog.waterMl / 1000).toFixed(1)} L / ${WATER_GOAL / 1000} L`,  p: pct(todayLog.waterMl, WATER_GOAL) },
    { label: "Workout",  value: `${todayLog.workoutMin} min / ${WORKOUT_GOAL} min`,                     p: pct(todayLog.workoutMin, WORKOUT_GOAL) },
    { label: "Calories", value: `${todayLog.caloriesConsumed} / ${caloriesGoal} kcal`,                 p: pct(todayLog.caloriesConsumed, caloriesGoal), zest: true },
  ], [todayLog, caloriesGoal]);

  const goalChecks = useMemo(() => [
    { label: "Steps",    met: todayLog.steps            >= STEP_GOAL   },
    { label: "Water",    met: todayLog.waterMl          >= WATER_GOAL  },
    { label: "Workout",  met: todayLog.workoutMin       >= WORKOUT_GOAL },
    { label: "Calories", met: todayLog.caloriesConsumed > 0 && todayLog.caloriesConsumed <= caloriesGoal },
  ], [todayLog, caloriesGoal]);

  const metCount = goalChecks.filter((g) => g.met).length;

  // Chart datasets (7 entries, ordered oldest→newest)
  const chartLogs = useMemo(() => [...weekLogs].reverse().slice(0, 7), [weekLogs]);

  const weeklySteps    = chartLogs.map((l) => ({ day: weekdayLabel(l.date), value: l.steps,          goal: STEP_GOAL  }));
  const weeklyCalories = chartLogs.map((l) => ({ day: weekdayLabel(l.date), value: l.caloriesBurned, goal: 500        }));
  const weeklyWater    = chartLogs.map((l) => ({ day: weekdayLabel(l.date), value: l.waterMl,        goal: WATER_GOAL }));
  const healthTrend    = chartLogs.map((l) => ({
    day:   weekdayLabel(l.date),
    value: calcHealthScore(l, user?.bmi ?? 22, caloriesGoal).total,
    goal:  75,
  }));

  // Achievements
  const achievements = useMemo(() => {
    const totalSteps = weekLogs.reduce((s, l) => s + l.steps, 0);
    const pts        = user?.rewardPoints ?? 0;
    return [
      { id: "first",    emoji: "🏅", name: "First Workout",    desc: "Logged your first activity",          unlocked: weekLogs.length >= 1         },
      { id: "streak7",  emoji: "🔥", name: "7-Day Streak",     desc: "Logged 7 days in a row",              unlocked: streak >= 7                  },
      { id: "100kstep", emoji: "🥇", name: "100K Steps",       desc: "Accumulated 100,000 total steps",     unlocked: totalSteps >= 100_000        },
      { id: "pts1000",  emoji: "🏆", name: "1,000 Points",     desc: "Earned 1,000 reward points",          unlocked: pts >= 1_000                 },
      { id: "water7",   emoji: "💧", name: "Water Master",     desc: "Hit water goal 7+ days",              unlocked: weeklySummary.waterGoalDays >= 7 },
      { id: "workout10",emoji: "💪", name: "10 Workout Days",  desc: "Completed 10 workout sessions",       unlocked: weekLogs.filter((l) => l.workoutMin >= 20).length >= 10 },
      { id: "streak30", emoji: "🌟", name: "30-Day Streak",    desc: "Logged 30 days in a row",             unlocked: streak >= 30                 },
      { id: "elite",    emoji: "👑", name: "Elite",            desc: "Earned 5,000 reward points",          unlocked: pts >= 5_000                 },
    ];
  }, [weekLogs, streak, user?.rewardPoints, weeklySummary]);

  const hasAnyData = weekLogs.length > 0 || todayLog.steps > 0;

  // ─── Render ──────────────────────────────────────────────────────────────

  if (loading) return <DashboardSkeleton />;
  if (error)   return <DashboardError msg={error} onRetry={load} />;
  if (!user)   return null;

  return (
    <ProtectedRoute>
      <Layout>

        {/* ═══════════ 1. HEADER ═══════════ */}
        <section className="mx-auto max-w-7xl px-6 pb-6 pt-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-sm font-medium text-muted-foreground">{greeting.line1}</div>
              <h1 className="font-display text-3xl font-bold md:text-4xl">
                {user.name.split(" ")[0]} 👋
              </h1>
              <p className="mt-2 text-muted-foreground">
                {!hasAnyData
                  ? "No activity logged yet — head to Fitness Tracker to get started!"
                  : greeting.line2}
                {hasAnyData && (
                  <> —{" "}
                    <span className="font-semibold text-primary">
                      {healthBreakdown.total}/100 health score
                    </span>
                  </>
                )}
              </p>
            </div>

            {/* Reward chip + next-reward */}
            <div className="flex flex-col items-end gap-2">
              <div className="flex items-center gap-3 rounded-2xl bg-card px-4 py-3 shadow-soft">
                <span className="grid h-10 w-10 place-items-center rounded-xl gradient-sun text-primary-foreground">
                  <Trophy className="h-5 w-5" />
                </span>
                <div>
                  <div className="text-xs text-muted-foreground">Reward points</div>
                  <div className="font-display text-xl font-bold">
                    {user.rewardPoints.toLocaleString()} pts
                  </div>
                </div>
              </div>
              {nextReward && (
                <div className="w-full rounded-2xl bg-card px-4 py-2.5 shadow-soft text-xs">
                  <div className="flex justify-between mb-1">
                    <span className="text-muted-foreground">Next unlock:</span>
                    <span className="font-semibold text-primary">{nextReward.label}</span>
                  </div>
                  <div className="text-muted-foreground mb-1.5">{nextReward.pointsNeeded} pts away</div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${nextReward.progressPct}%` }}
                      transition={{ duration: 0.7 }}
                      className="h-full gradient-sun rounded-full"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ═══════════ NO DATA STATE ═══════════ */}
        {!hasAnyData && (
          <section className="mx-auto max-w-7xl px-6 pb-12">
            <div className="rounded-3xl border border-dashed border-border bg-card p-12 text-center shadow-soft">
              <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl gradient-leaf text-primary-foreground mb-5">
                <Activity className="h-8 w-8" />
              </div>
              <h3 className="font-display text-2xl font-semibold">No activity logged yet</h3>
              <p className="mt-2 text-muted-foreground max-w-sm mx-auto text-sm">
                Use the Fitness Tracker to log your first workout. Steps, calories, water
                and your health score will all appear here automatically.
              </p>
              <Link
                to="/fitness-tracker"
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-transform hover:scale-[1.02]"
              >
                <Plus className="h-4 w-4" /> Log your first activity
              </Link>
            </div>
          </section>
        )}

        {/* ═══════════ MAIN CONTENT (only when data exists) ═══════════ */}
        {hasAnyData && (
          <>
            {/* ── 2. STAT CARDS ── */}
            <section className="mx-auto grid max-w-7xl gap-5 px-6 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard icon={Footprints} label="Steps today"
                value={todayLog.steps.toLocaleString()}
                sub={`Goal ${STEP_GOAL.toLocaleString()}`}
                progress={pct(todayLog.steps, STEP_GOAL)} />
              <StatCard icon={Flame} label="Calories consumed"
                value={`${todayLog.caloriesConsumed} kcal`}
                sub={`of ${caloriesGoal}`}
                progress={pct(todayLog.caloriesConsumed, caloriesGoal)} tone="zest" />
              <StatCard icon={Activity} label="Calories burned"
                value={`${todayLog.caloriesBurned} kcal`}
                sub="From workouts"
                progress={Math.min(pct(todayLog.caloriesBurned, 600), 100)} />
              <StatCard icon={Droplets} label="Water intake"
                value={`${(todayLog.waterMl / 1000).toFixed(1)} L`}
                sub={`of ${WATER_GOAL / 1000} L`}
                progress={pct(todayLog.waterMl, WATER_GOAL)} tone="zest" />
            </section>

            {/* ── 3. HEALTH SCORE + DAILY COMPLETION ── */}
            <section className="mx-auto mt-6 grid max-w-7xl gap-5 px-6 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <HealthScoreCard breakdown={healthBreakdown} />
              </div>
              <DailyCompletionCard metCount={metCount} totalGoals={4} />
            </section>

            {/* ── 4. GOAL PROGRESS + BMI + REWARDS ── */}
            <section className="mx-auto mt-6 grid max-w-7xl gap-5 px-6 lg:grid-cols-3">
              {/* Goal progress */}
              <motion.div
                initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }} className="rounded-3xl bg-card p-6 shadow-soft"
              >
                <SectionTitle icon={Target} title="Today's Goals" />
                <div className="space-y-4">
                  {goals.map((g) => (
                    <div key={g.label}>
                      <div className="flex items-center justify-between mb-1.5 text-sm">
                        <span className="font-medium">{g.label}</span>
                        <span className="font-semibold tabular-nums text-xs">
                          {g.value}{" "}
                          <span className={`font-bold ${g.p >= 100 ? "text-primary" : g.zest ? "text-zest" : "text-muted-foreground"}`}>
                            {g.p}%
                          </span>
                        </span>
                      </div>
                      <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                        <motion.div
                          initial={{ width: 0 }} animate={{ width: `${g.p}%` }}
                          transition={{ duration: 0.7, ease: "easeOut" }}
                          className={`h-full rounded-full ${g.p >= 100 ? "gradient-leaf" : g.zest ? "gradient-sun" : "gradient-leaf"}`}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>

              {/* BMI */}
              <div className="rounded-3xl gradient-leaf p-6 text-primary-foreground shadow-pop">
                <Heart className="h-6 w-6" />
                <div className="mt-3 text-sm opacity-90">Your BMI</div>
                <div className="font-display text-3xl font-bold">{user.bmi.toFixed(1)}</div>
                <div className="mt-1 text-xs opacity-90">
                  {user.bmi < 18.5 ? "Underweight"
                    : user.bmi < 25 ? "Healthy — keep going!"
                    : user.bmi < 30 ? "Overweight" : "Obese"}
                </div>
                <div className="mt-1 text-xs opacity-80">Ideal: {idealMin}–{idealMax} kg</div>
                <Link to="/bmi-calculator"
                  className="mt-4 inline-flex items-center gap-1 text-sm font-semibold underline-offset-2 hover:underline">
                  Recalculate <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {/* Rewards */}
              <div className="rounded-3xl bg-card p-6 shadow-soft">
                <TrendingUp className="h-6 w-6 text-primary" />
                <div className="mt-2 font-display text-lg font-semibold">
                  {user.rewardPoints.toLocaleString()} points
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  {user.rewardPoints === 0     ? "Start logging to earn points."
                    : user.rewardPoints < 500  ? "Good start — keep logging!"
                    : user.rewardPoints < 1500 ? "Great streak — keep going!"
                    : "Amazing! Check your coupons."}
                </p>
                {nextReward && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    <span className="font-semibold text-primary">{nextReward.pointsNeeded} pts</span>{" "}
                    left for <span className="font-semibold">{nextReward.label}</span>
                  </p>
                )}
                <Link to="/rewards"
                  className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
                  View rewards <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </section>

            {/* ── 5. WEEKLY SUMMARY ── */}
            <section className="mx-auto mt-6 max-w-7xl px-6">
              <WeeklySummaryCard summary={weeklySummary} streak={streak} />
            </section>

            {/* ── 6. INSIGHTS ── */}
            <section className="mx-auto mt-6 max-w-7xl px-6">
              <InsightsList insights={insights} />
            </section>

            {/* ── 7. TODAY'S SNAPSHOT ── */}
            <section className="mx-auto mt-6 max-w-7xl px-6">
              <motion.div
                initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }} className="rounded-3xl bg-card p-6 shadow-soft"
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-display text-xl font-semibold">Today's Snapshot</h3>
                  <div className="rounded-full bg-leaf/60 px-3 py-1 text-xs font-semibold text-primary">
                    {todayLog.activity}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  {[
                    { label: "Steps",    value: todayLog.steps.toLocaleString(),              p: pct(todayLog.steps, STEP_GOAL) },
                    { label: "Water",    value: `${(todayLog.waterMl / 1000).toFixed(1)} L`, p: pct(todayLog.waterMl, WATER_GOAL) },
                    { label: "Cal In",   value: `${todayLog.caloriesConsumed} kcal`,          p: pct(todayLog.caloriesConsumed, caloriesGoal) },
                    { label: "Cal Burn", value: `${todayLog.caloriesBurned} kcal`,            p: Math.min(pct(todayLog.caloriesBurned, 600), 100) },
                  ].map((s) => (
                    <div key={s.label} className="rounded-2xl bg-leaf/40 px-4 py-3">
                      <div className="text-xs text-muted-foreground mb-1">{s.label}</div>
                      <div className="font-display text-xl font-bold">{s.value}</div>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                        <motion.div
                          initial={{ width: 0 }} animate={{ width: `${s.p}%` }}
                          transition={{ duration: 0.7, ease: "easeOut" }}
                          className="h-full gradient-leaf rounded-full"
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <Link to="/fitness-tracker"
                  className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-transform hover:scale-[1.02]">
                  <Plus className="h-3.5 w-3.5" /> Update today's activity
                </Link>
              </motion.div>
            </section>

            {/* ── 8. HEALTH TREND ── */}
            <section className="mx-auto mt-6 max-w-7xl px-6">
              <BarChart title="Health Score Trend" subtitle="Daily score this week (target 75)"
                data={healthTrend} maxVal={100} format={(v) => `${v}`} tone="primary" />
            </section>

            {/* ── 9. WEEKLY CHARTS ── */}
            <section className="mx-auto mt-5 max-w-7xl gap-5 px-6 grid lg:grid-cols-2">
              <BarChart title="Weekly Steps" subtitle="vs 10,000 goal"
                data={weeklySteps} maxVal={STEP_GOAL * 1.3}
                format={(v) => v === 0 ? "—" : `${(v / 1000).toFixed(1)}k`} />
              <BarChart title="Calories Burned" subtitle="vs 500 kcal goal"
                data={weeklyCalories} maxVal={700}
                format={(v) => v === 0 ? "—" : `${v}`} tone="zest" />
            </section>
            <section className="mx-auto mt-5 max-w-7xl px-6">
              <BarChart title="Water Intake" subtitle="vs 2,500 ml goal"
                data={weeklyWater} maxVal={3000}
                format={(v) => v === 0 ? "—" : `${(v / 1000).toFixed(1)}L`} />
            </section>

            {/* ── 10. PERSONAL BEST + MONTHLY SUMMARY ── */}
            <section className="mx-auto mt-5 max-w-7xl gap-5 px-6 grid lg:grid-cols-2">
              <PersonalBestCard best={personalBest} />
              <MonthlySummaryCard summary={monthSummary} monthLabel={monthLabel} />
            </section>

            {/* ── 11. ACHIEVEMENTS ── */}
            <section className="mx-auto mt-5 max-w-7xl px-6">
              <AchievementsCard achievements={achievements} />
            </section>

            {/* ── 12. GOAL SUMMARY GRID ── */}
            <section className="mx-auto mt-5 max-w-7xl px-6">
              <motion.div
                initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }} className="rounded-3xl bg-card p-6 shadow-soft"
              >
                <SectionTitle icon={Zap} title="Goal Summary" />
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {goalChecks.map((g) => (
                    <div key={g.label}
                      className={`flex flex-col items-center gap-1.5 rounded-2xl px-4 py-4 text-center ${g.met ? "bg-leaf/40" : "bg-muted/50"}`}
                    >
                      <span className="text-2xl">{g.met ? "✅" : "⭕"}</span>
                      <span className="font-medium text-sm">{g.label}</span>
                      <span className={`text-xs font-bold ${g.met ? "text-primary" : "text-muted-foreground"}`}>
                        {g.met ? "Done" : "Pending"}
                      </span>
                    </div>
                  ))}
                </div>
                <div className={`mt-4 rounded-2xl px-4 py-3 text-sm font-semibold text-center ${metCount === 4 ? "gradient-leaf text-primary-foreground" : "bg-muted"}`}>
                  {metCount === 4 ? "🏆 All goals completed today!" : `${metCount} / 4 goals completed`}
                </div>
              </motion.div>
            </section>

            {/* ── 13. QUICK ACTIONS ── */}
            <section className="mx-auto mt-5 max-w-7xl px-6">
              <motion.div
                initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }} className="rounded-3xl bg-card p-6 shadow-soft"
              >
                <h3 className="font-display text-lg font-semibold mb-4">Quick Actions</h3>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    { to: "/fitness-tracker", icon: Activity,   label: "Log Activity",  grad: "gradient-leaf" },
                    { to: "/bmi-calculator",  icon: Calculator, label: "Calculate BMI", grad: "gradient-sun"  },
                    { to: "/rewards",         icon: Gift,       label: "View Rewards",  grad: "gradient-leaf" },
                    { to: "/analytics",       icon: BarChart2,  label: "Analytics",     grad: "gradient-sun"  },
                  ].map(({ to, icon: Icon, label, grad }) => (
                    <Link key={to} to={to}
                      className="flex flex-col items-center gap-2 rounded-2xl bg-muted/50 px-4 py-4 text-center text-sm font-semibold transition-transform hover:scale-[1.03] hover:shadow-soft"
                    >
                      <span className={`grid h-10 w-10 place-items-center rounded-xl ${grad} text-primary-foreground`}>
                        <Icon className="h-5 w-5" />
                      </span>
                      {label}
                    </Link>
                  ))}
                </div>
              </motion.div>
            </section>
          </>
        )}

        {/* ═══════════ MEAL RECOMMENDATIONS (always visible) ═══════════ */}
        <section className="mx-auto max-w-7xl px-6 py-12">
          <div className="mb-6 flex items-center gap-2">
            <Salad className="h-5 w-5 text-primary" />
            <h2 className="font-display text-xl font-semibold">Recommended meals for your goal</h2>
            {user.goal && (
              <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                {user.goal}
              </span>
            )}
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {foods
              .filter((f) => {
                if (user.goal === "Weight Loss")     return f.tags.includes("Weight Loss");
                if (user.goal === "Muscle Building") return f.tags.includes("Muscle Building");
                if (user.goal === "High Protein")    return f.tags.includes("High Protein");
                if (user.goal === "Diabetic Diet")   return f.tags.includes("Diabetic");
                return true;
              })
              .slice(0, 3)
              .map((f, i) => <FoodCard key={f.id} food={f} index={i} />)}
          </div>
        </section>

      </Layout>
    </ProtectedRoute>
  );
}

// ─── Inline sub-components (keep dashboard.tsx self-contained) ────────────────

// ── Health Score Card ──────────────────────────────────────────────────────────

function HealthScoreCard({ breakdown }: { breakdown: HealthBreakdown }) {
  const r    = 40;
  const circ = 2 * Math.PI * r;
  const dash = circ * (breakdown.total / 100);

  const items = [
    { key: "steps"    as const, label: "Steps",    max: 30, color: "bg-primary"    },
    { key: "workout"  as const, label: "Workout",  max: 25, color: "bg-primary"    },
    { key: "water"    as const, label: "Water",    max: 20, color: "bg-sky-400"    },
    { key: "calories" as const, label: "Calories", max: 15, color: "bg-orange-400" },
    { key: "bmi"      as const, label: "BMI",      max: 10, color: "bg-violet-400" },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }} className="rounded-3xl bg-card p-6 shadow-soft"
    >
      <div className="flex items-center gap-2 mb-5">
        <Activity className="h-5 w-5 text-primary" />
        <h3 className="font-display text-lg font-semibold">Health Score</h3>
      </div>
      <div className="flex items-center gap-6">
        <div className="relative shrink-0">
          <svg width="100" height="100" className="-rotate-90">
            <circle cx="50" cy="50" r={r} fill="none" strokeWidth="10" className="stroke-muted" />
            <motion.circle cx="50" cy="50" r={r} fill="none" strokeWidth="10"
              strokeLinecap="round" className="stroke-primary"
              initial={{ strokeDasharray: `0 ${circ}` }}
              animate={{ strokeDasharray: `${dash} ${circ}` }}
              transition={{ duration: 1, ease: "easeOut" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-display text-2xl font-bold leading-none">{breakdown.total}</span>
            <span className="text-[10px] text-muted-foreground">/100</span>
          </div>
        </div>
        <div className="flex-1 space-y-2.5">
          {items.map((item) => {
            const score = breakdown[item.key];
            const p     = Math.round((score / item.max) * 100);
            return (
              <div key={item.key}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-muted-foreground">{item.label}</span>
                  <span className="font-semibold">{score}/{item.max}</span>
                </div>
                <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }} animate={{ width: `${p}%` }}
                    transition={{ duration: 0.6 }}
                    className={`h-full rounded-full ${item.color}`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div className="mt-4 rounded-xl bg-leaf/40 px-4 py-2 text-sm font-semibold text-primary">
        {healthScoreLabel(breakdown.total)}
      </div>
    </motion.div>
  );
}

// ── Daily Completion Ring ──────────────────────────────────────────────────────

function DailyCompletionCard({ metCount, totalGoals }: { metCount: number; totalGoals: number }) {
  const p      = totalGoals > 0 ? Math.round((metCount / totalGoals) * 100) : 0;
  const r      = 44;
  const circ   = 2 * Math.PI * r;
  const dash   = circ * (p / 100);
  const allDone = metCount === totalGoals;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }} className="rounded-3xl bg-card p-6 shadow-soft flex flex-col items-center text-center"
    >
      <div className="flex items-center gap-2 mb-4 self-start">
        <Target className="h-5 w-5 text-primary" />
        <h3 className="font-display text-lg font-semibold">Today's Progress</h3>
      </div>
      <div className="relative">
        <svg width="120" height="120" className="-rotate-90">
          <circle cx="60" cy="60" r={r} fill="none" strokeWidth="12" className="stroke-muted" />
          <motion.circle cx="60" cy="60" r={r} fill="none" strokeWidth="12"
            strokeLinecap="round"
            className={allDone ? "stroke-primary" : p >= 50 ? "stroke-zest" : "stroke-muted-foreground/40"}
            initial={{ strokeDasharray: `0 ${circ}` }}
            animate={{ strokeDasharray: `${dash} ${circ}` }}
            transition={{ duration: 1, ease: "easeOut" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-3xl font-bold leading-none">{p}%</span>
          <span className="text-[10px] text-muted-foreground mt-0.5">complete</span>
        </div>
      </div>
      <div className="mt-4 font-semibold text-sm">{metCount} / {totalGoals} Goals Completed</div>
      <div className={`mt-3 w-full rounded-2xl px-4 py-2.5 text-sm font-semibold ${allDone ? "gradient-leaf text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
        {allDone ? "🏆 All goals done!" : p >= 75 ? "Almost there — final push! 💪" : p >= 50 ? "Halfway done ☀️" : "Let's get moving! 🚀"}
      </div>
    </motion.div>
  );
}

// ── Weekly Summary Card ────────────────────────────────────────────────────────

function WeeklySummaryCard({ summary, streak }: { summary: WeeklySummary; streak: number }) {
  const rows = [
    { icon: Footprints,   label: "Steps Goal",    days: summary.stepGoalDays     },
    { icon: Droplets,     label: "Water Goal",    days: summary.waterGoalDays    },
    { icon: Dumbbell,     label: "Workout Goal",  days: summary.workoutGoalDays  },
    { icon: Flame,        label: "Calories Goal", days: summary.caloriesGoalDays },
  ];
  const total = summary.totalDays || 7;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }} className="rounded-3xl bg-card p-6 shadow-soft"
    >
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <CalendarCheck className="h-5 w-5 text-primary" />
          <h3 className="font-display text-lg font-semibold">Weekly Summary</h3>
        </div>
        <div className="flex items-center gap-1.5 rounded-full bg-leaf/50 px-3 py-1">
          <Flame className="h-3.5 w-3.5 text-primary" />
          <span className="text-xs font-bold text-primary">
            {streak} day streak 🔥
          </span>
        </div>
      </div>
      <div className="space-y-4">
        {rows.map(({ icon: Icon, label, days }, i) => {
          const p   = total > 0 ? Math.min(Math.round((days / total) * 100), 100) : 0;
          const met = days >= total && total > 0;
          return (
            <motion.div key={label} initial={{ opacity: 0, x: -8 }} whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }} transition={{ delay: i * 0.06 }} className="flex items-center gap-3"
            >
              <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl text-primary-foreground ${met ? "gradient-leaf" : "bg-muted"}`}>
                <Icon className={`h-4 w-4 ${met ? "" : "text-muted-foreground"}`} />
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium">{label}</span>
                  <span className={`text-xs font-bold tabular-nums ${met ? "text-primary" : "text-muted-foreground"}`}>
                    {days} / {total} days
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <motion.div initial={{ width: 0 }} animate={{ width: `${p}%` }}
                    transition={{ duration: 0.7, ease: "easeOut", delay: i * 0.06 }}
                    className={`h-full rounded-full ${met ? "gradient-leaf" : "gradient-sun"}`}
                  />
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
      <div className="mt-5 rounded-2xl gradient-leaf px-4 py-3 text-primary-foreground">
        <div className="text-xs opacity-80 mb-0.5">Current Streak</div>
        <div className="font-display text-2xl font-bold">
          {streak === 0 ? "Start today!" : `🔥 ${streak} Day${streak > 1 ? "s" : ""}`}
        </div>
        {streak >= 3 && <p className="mt-0.5 text-xs opacity-80">You're on fire — keep it going!</p>}
      </div>
    </motion.div>
  );
}

// ── Insights List ──────────────────────────────────────────────────────────────

const KIND_BG: Record<Insight["kind"], string> = {
  success: "bg-green-50  border-green-200  dark:bg-green-950/30  dark:border-green-800",
  warning: "bg-amber-50  border-amber-200  dark:bg-amber-950/30  dark:border-amber-800",
  info:    "bg-blue-50   border-blue-200   dark:bg-blue-950/30   dark:border-blue-800",
  fire:    "bg-orange-50 border-orange-200 dark:bg-orange-950/30 dark:border-orange-800",
};

function InsightsList({ insights }: { insights: Insight[] }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }} className="rounded-3xl bg-card p-6 shadow-soft"
    >
      <div className="flex items-center gap-2 mb-5">
        <Lightbulb className="h-5 w-5 text-primary" />
        <h3 className="font-display text-lg font-semibold">Today's Insights</h3>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {insights.map((ins, i) => (
          <motion.div key={i}
            initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.07 }}
            className={`flex items-start gap-3 rounded-2xl border px-4 py-3 ${KIND_BG[ins.kind]}`}
          >
            <span className="text-xl shrink-0 leading-none mt-0.5">{ins.icon}</span>
            <p className="text-sm font-medium leading-snug">{ins.text}</p>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}

// ── Bar Chart (inline WeeklyChart) ────────────────────────────────────────────

type ChartDay = { day: string; value: number; goal?: number };

function BarChart({
  title, subtitle, data, maxVal, format, tone = "primary",
}: {
  title: string; subtitle?: string; data: ChartDay[]; maxVal: number;
  format: (v: number) => string; tone?: "primary" | "zest";
}) {
  const grad    = tone === "zest" ? "gradient-sun" : "gradient-leaf";
  const hasData = data.some((d) => d.value > 0);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }} className="rounded-3xl bg-card p-6 shadow-soft"
    >
      <div className="mb-5">
        <h3 className="font-display text-lg font-semibold">{title}</h3>
        {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
      </div>
      {!hasData ? (
        <div className="flex h-40 flex-col items-center justify-center gap-2 rounded-2xl bg-muted/40">
          <span className="text-2xl">📊</span>
          <p className="text-xs text-muted-foreground text-center max-w-45">
            No data yet — log activity to see your progress here.
          </p>
        </div>
      ) : (
        <div className="flex h-40 items-end gap-1.5">
          {data.map((d, i) => {
            const p       = maxVal > 0 ? Math.min((d.value / maxVal) * 100, 100) : 0;
            const goalPct = d.goal && maxVal > 0 ? Math.min((d.goal / maxVal) * 100, 100) : null;
            const metGoal = d.goal ? d.value >= d.goal : d.value > 0;
            const isEmpty = d.value === 0;
            return (
              <div key={`${d.day}-${i}`} className="relative flex flex-1 flex-col items-center gap-1">
                <div className="text-[10px] font-medium text-muted-foreground mb-1 h-3">
                  {isEmpty ? "—" : format(d.value)}
                </div>
                <div className="relative w-full flex-1 flex items-end">
                  {goalPct !== null && (
                    <div className="absolute left-0 right-0 border-t border-dashed border-muted-foreground/40 z-10" style={{ bottom: `${goalPct}%` }} />
                  )}
                  {isEmpty ? (
                    <div className="w-full rounded-t-lg bg-muted/50 border border-dashed border-border" style={{ height: 6 }} />
                  ) : (
                    <motion.div
                      initial={{ height: 0 }} animate={{ height: `${p}%` }}
                      transition={{ duration: 0.6, delay: i * 0.06, ease: "easeOut" }}
                      className={`w-full rounded-t-lg ${metGoal ? grad : "bg-muted"}`}
                      style={{ minHeight: 6 }}
                    />
                  )}
                </div>
                <span className="text-[10px] text-muted-foreground">{d.day}</span>
              </div>
            );
          })}
        </div>
      )}
      <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1"><span className="inline-block h-2 w-2 rounded-full bg-primary" /> Met goal</span>
        <span className="flex items-center gap-1"><span className="inline-block h-2 w-2 rounded-full bg-muted border border-border" /> Below goal</span>
      </div>
    </motion.div>
  );
}

// ── Personal Best Card ────────────────────────────────────────────────────────

function PersonalBestCard({ best }: { best: PBType }) {
  const records = [
    { emoji: "🏆", label: "Highest Steps",         value: best.highestSteps.toLocaleString(),           unit: "steps", grad: "gradient-leaf" },
    { emoji: "🏋️", label: "Longest Workout",       value: String(best.longestWorkout),                  unit: "min",   grad: "gradient-sun"  },
    { emoji: "🔥", label: "Highest Calories Burned",value: best.highestBurn.toLocaleString(),           unit: "kcal",  grad: "gradient-leaf" },
    { emoji: "💧", label: "Highest Water Intake",   value: (best.highestWater / 1000).toFixed(1),       unit: "L",     grad: "gradient-sun"  },
  ];
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }} className="rounded-3xl bg-card p-6 shadow-soft"
    >
      <div className="flex items-center gap-2 mb-5">
        <Trophy className="h-5 w-5 text-zest" />
        <h3 className="font-display text-lg font-semibold">Personal Bests</h3>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {records.map(({ emoji, label, value, unit, grad }, i) => (
          <motion.div key={label}
            initial={{ opacity: 0, scale: 0.95 }} whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }} transition={{ delay: i * 0.07 }}
            className="rounded-2xl bg-muted/50 p-4"
          >
            <span className={`grid h-9 w-9 place-items-center rounded-xl ${grad} text-primary-foreground mb-3 text-lg`}>
              {emoji}
            </span>
            <div className="text-xs text-muted-foreground mb-1">{label}</div>
            <div className="font-display text-xl font-bold leading-none">
              {value}<span className="text-sm font-normal text-muted-foreground ml-1">{unit}</span>
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}

// ── Monthly Summary Card ──────────────────────────────────────────────────────

function MonthlySummaryCard({ summary, monthLabel }: { summary: MSType; monthLabel: string }) {
  const stats = [
    { emoji: "👟", label: "Total Steps",      value: summary.totalSteps >= 1_000_000 ? `${(summary.totalSteps / 1_000_000).toFixed(2)}M` : summary.totalSteps.toLocaleString(), unit: "steps" },
    { emoji: "🔥", label: "Calories Burned",  value: summary.totalCalsBurned.toLocaleString(), unit: "kcal" },
    { emoji: "⏱️", label: "Workout Time",    value: summary.totalWorkoutMin >= 60 ? `${(summary.totalWorkoutMin / 60).toFixed(1)}` : String(summary.totalWorkoutMin), unit: summary.totalWorkoutMin >= 60 ? "hrs" : "min" },
    { emoji: "💧", label: "Water Intake",     value: (summary.totalWaterMl / 1000).toFixed(1), unit: "L" },
  ];
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }} className="rounded-3xl bg-card p-6 shadow-soft"
    >
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <Clock className="h-5 w-5 text-primary" />
          <h3 className="font-display text-lg font-semibold">{monthLabel} Summary</h3>
        </div>
        <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
          {summary.activeDays} active days
        </span>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {stats.map(({ emoji, label, value, unit }, i) => (
          <motion.div key={label}
            initial={{ opacity: 0, y: 8 }} whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }} transition={{ delay: i * 0.07 }}
            className="rounded-2xl bg-muted/50 p-4"
          >
            <span className="text-xl">{emoji}</span>
            <div className="text-xs text-muted-foreground mt-2 mb-1">{label}</div>
            <div className="font-display text-xl font-bold leading-none">
              {value}<span className="text-sm font-normal text-muted-foreground ml-1">{unit}</span>
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}

// ── Achievements Card ─────────────────────────────────────────────────────────

type Achievement = { id: string; emoji: string; name: string; desc: string; unlocked: boolean };

function AchievementsCard({ achievements }: { achievements: Achievement[] }) {
  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }} className="rounded-3xl bg-card p-6 shadow-soft"
    >
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <Trophy className="h-5 w-5 text-zest" />
          <h3 className="font-display text-lg font-semibold">Achievements</h3>
        </div>
        <span className="rounded-full bg-zest/10 px-2.5 py-1 text-xs font-bold text-zest">
          {unlockedCount} / {achievements.length} unlocked
        </span>
      </div>
      <div className="grid gap-2.5 sm:grid-cols-2">
        {achievements.map((a, i) => (
          <motion.div key={a.id}
            initial={{ opacity: 0, x: -8 }} whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }} transition={{ delay: i * 0.05 }}
            className={`flex items-center gap-3 rounded-2xl px-4 py-3 ${a.unlocked ? "bg-leaf/40" : "bg-muted/50 opacity-60"}`}
          >
            <span className="text-2xl shrink-0 leading-none">{a.emoji}</span>
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-sm leading-none">{a.name}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{a.desc}</div>
            </div>
            <span className={`shrink-0 text-xs font-bold ${a.unlocked ? "text-primary" : "text-muted-foreground"}`}>
              {a.unlocked ? "✔" : "🔒"}
            </span>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}