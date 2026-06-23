import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  BarChart2, Footprints, Droplets, Flame, Activity, Target,
  Trophy, TrendingUp, TrendingDown, Download, Share2, Dumbbell,
  CheckCircle2, XCircle, ChevronRight,
} from "lucide-react";
import { Layout } from "@/components/fitbite/Layout";
import { ProtectedRoute } from "@/components/fitbite/ProtectedRoute";
import { supabase } from "@/lib/supabase";

// ─────────────────────────────────────────────────────────────────────────────
// Route
// ─────────────────────────────────────────────────────────────────────────────

export const Route = createFileRoute("/analytics")({
  component: Analytics,
  head: () => ({ meta: [{ title: "Analytics — FitBite" }] }),
});

// ─────────────────────────────────────────────────────────────────────────────
// Types & Constants
// ─────────────────────────────────────────────────────────────────────────────

type FitnessLog = {
  id:                string;
  user_id:           string | null;
  steps:             number;
  distance:          number;
  workout:           number;
  calories_burned:   number;
  calories_consumed: number;
  water:             number;
  points_earned:     number;
  date:              string;
};

type RangeOption = { label: string; days: number };
type PeriodTab   = "week" | "month" | "year";

const STEP_GOAL  = 10000;
const WATER_GOAL = 2500;
const BURN_GOAL  = 400;
const CAL_MIN    = 1200;
const CAL_MAX    = 2200;

const RANGE_OPTIONS: RangeOption[] = [
  { label: "7 days",  days: 7  },
  { label: "30 days", days: 30 },
  { label: "90 days", days: 90 },
];

// ─────────────────────────────────────────────────────────────────────────────
// Score & Grade helpers
// ─────────────────────────────────────────────────────────────────────────────

function calcScore(e: FitnessLog): number {
  const stepScore    = Math.min(e.steps         / STEP_GOAL,  1) * 35;
  const workoutScore = Math.min(e.workout        / 45,         1) * 30;
  const waterScore   = Math.min(e.water          / WATER_GOAL, 1) * 20;
  const calScore     = e.calories_consumed < CAL_MAX && e.calories_consumed > CAL_MIN ? 15 : 7;
  return Math.round(stepScore + workoutScore + waterScore + calScore);
}

function healthGrade(score: number): { grade: string; label: string; color: string } {
  if (score >= 90) return { grade: "A+", label: "Outstanding",  color: "text-emerald-500" };
  if (score >= 80) return { grade: "A",  label: "Excellent",    color: "text-emerald-400" };
  if (score >= 70) return { grade: "B",  label: "Good",         color: "text-lime-500"    };
  if (score >= 60) return { grade: "C",  label: "Average",      color: "text-yellow-500"  };
  if (score >= 50) return { grade: "D",  label: "Needs work",   color: "text-orange-500"  };
  return              { grade: "F",  label: "Keep going!",  color: "text-red-500"     };
}

function pct(hit: number, total: number) {
  return total === 0 ? 0 : Math.round((hit / total) * 100);
}

// ─────────────────────────────────────────────────────────────────────────────
// CSV / share helpers (no external libs needed for CSV)
// ─────────────────────────────────────────────────────────────────────────────

function exportCSV(logs: FitnessLog[]) {
  const header = "Date,Steps,Workout (min),Calories Burned,Calories Consumed,Water (ml),Score";
  const rows = logs.map((l) =>
    [l.date, l.steps, l.workout, l.calories_burned, l.calories_consumed, l.water, calcScore(l)].join(",")
  );
  const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv" });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href     = url;
  a.download = `fitbite-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

async function shareReport(avgScore: number) {
  const text = `My FitBite weekly score: ${avgScore}/100 🏆 — tracked with FitBite`;
  if (navigator.share) {
    await navigator.share({ title: "My FitBite Report", text });
  } else {
    await navigator.clipboard.writeText(text);
    alert("Report copied to clipboard!");
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Skeleton loader
// ─────────────────────────────────────────────────────────────────────────────

function SkeletonCard({ className = "" }: { className?: string }) {
  return (
    <div className={`rounded-3xl bg-card shadow-soft animate-pulse ${className}`}>
      <div className="p-6 space-y-3">
        <div className="h-4 w-1/3 rounded-full bg-muted" />
        <div className="h-8 w-1/2 rounded-full bg-muted" />
        <div className="h-32 w-full rounded-2xl bg-muted" />
      </div>
    </div>
  );
}

function SkeletonPage() {
  return (
    <ProtectedRoute>
      <Layout>
        <section className="border-b border-border/60 bg-leaf/40">
          <div className="mx-auto max-w-7xl px-6 py-14 space-y-4 animate-pulse">
            <div className="h-6 w-32 rounded-full bg-muted" />
            <div className="h-12 w-64 rounded-full bg-muted" />
            <div className="h-4 w-48 rounded-full bg-muted" />
          </div>
        </section>
        <div className="mx-auto max-w-7xl px-6 py-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => <SkeletonCard key={i} />)}
        </div>
        <div className="mx-auto max-w-7xl px-6 pb-10 grid gap-6 lg:grid-cols-2">
          {[...Array(4)].map((_, i) => <SkeletonCard key={i} />)}
        </div>
      </Layout>
    </ProtectedRoute>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Empty state
// ─────────────────────────────────────────────────────────────────────────────

function EmptyState() {
  const navigate = useNavigate();
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-sm py-24 text-center"
    >
      <div className="text-6xl mb-4">📊</div>
      <h3 className="font-display text-xl font-semibold mb-2">No analytics yet</h3>
      <p className="text-sm text-muted-foreground mb-6">
        Log your first workout to start seeing your performance data here.
      </p>
      <button
        onClick={() => navigate({ to: "/fitness-tracker" })}
        className="inline-flex items-center gap-2 rounded-full gradient-leaf px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-pop hover:opacity-90 transition active:scale-95"
      >
        Go to Fitness Tracker <ChevronRight className="h-4 w-4" />
      </button>
    </motion.div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Chart card (preserved + dark-mode goal line fix)
// ─────────────────────────────────────────────────────────────────────────────

function ChartCard({
  title, subtitle, data, icon: Icon, format, maxVal, tone = "primary",
}: {
  title:    string;
  subtitle: string;
  data:     { day: string; value: number; goal: number }[];
  icon:     typeof Footprints;
  format:   (v: number) => string;
  maxVal:   number;
  tone?:    "primary" | "zest";
}) {
  const grad = tone === "zest" ? "gradient-sun" : "gradient-leaf";
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="rounded-3xl bg-card p-6 shadow-soft"
    >
      <div className="flex items-center gap-3 mb-5">
        <span className={`grid h-9 w-9 place-items-center rounded-xl ${grad} text-primary-foreground`}>
          <Icon className="h-5 w-5" />
        </span>
        <div>
          <h3 className="font-display text-lg font-semibold leading-tight">{title}</h3>
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        </div>
      </div>
      <div className="flex h-44 items-end gap-1.5">
        {data.map((d, i) => {
          const barPct  = Math.min((d.value / maxVal) * 100, 100);
          const goalPct = Math.min((d.goal  / maxVal) * 100, 100);
          return (
            <div key={`${d.day}-${i}`} className="relative flex flex-1 flex-col items-center gap-1">
              <div className="text-[9px] font-medium text-muted-foreground leading-tight">
                {format(d.value)}
              </div>
              <div className="relative w-full flex-1 flex items-end">
                {/* Goal dashed line */}
                <div
                  className="absolute left-0 right-0 border-t border-dashed border-muted-foreground/50 z-10"
                  style={{ bottom: `${goalPct}%` }}
                />
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${barPct}%` }}
                  transition={{ duration: 0.55, delay: i * 0.06 }}
                  className={`w-full rounded-t-xl ${d.value >= d.goal ? grad : "bg-muted dark:bg-muted/60"}`}
                  style={{ minHeight: 4 }}
                />
              </div>
              <span className="text-[10px] text-muted-foreground">{d.day}</span>
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-primary" /> Met goal
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-muted border border-border" /> Below
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-2 w-4 border-t border-dashed border-muted-foreground/60" /> Target
        </span>
      </div>
    </motion.div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Progress bar
// ─────────────────────────────────────────────────────────────────────────────

function ProgressBar({ value, tone = "primary" }: { value: number; tone?: "primary" | "zest" }) {
  const grad = tone === "zest" ? "gradient-sun" : "gradient-leaf";
  return (
    <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
      <motion.div
        initial={{ width: 0 }}
        whileInView={{ width: `${Math.min(value, 100)}%` }}
        viewport={{ once: true }}
        transition={{ duration: 0.7 }}
        className={`h-full rounded-full ${grad}`}
      />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Stat chip — for averages row
// ─────────────────────────────────────────────────────────────────────────────

function AvgChip({
  icon: Icon, label, value, sub, tone = "primary",
}: {
  icon: typeof Footprints;
  label: string;
  value: string;
  sub?: string;
  tone?: "primary" | "zest";
}) {
  const grad = tone === "zest" ? "gradient-sun" : "gradient-leaf";
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true }}
      className="rounded-3xl bg-card p-5 shadow-soft flex items-center gap-4"
    >
      <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${grad} text-primary-foreground`}>
        <Icon className="h-5 w-5" />
      </span>
      <div>
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className="font-display text-2xl font-bold leading-tight">{value}</div>
        {sub && <div className="text-xs text-muted-foreground mt-0.5">{sub}</div>}
      </div>
    </motion.div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Analytics component
// ─────────────────────────────────────────────────────────────────────────────

function Analytics() {
  const [logs,      setLogs]      = useState<FitnessLog[]>([]);
  const [prevLogs,  setPrevLogs]  = useState<FitnessLog[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [range,     setRange]     = useState(7);
  const [period,    setPeriod]    = useState<PeriodTab>("week");

  const userId: string | null = (() => {
    try { return JSON.parse(localStorage.getItem("fitbiteUser") || "{}").id ?? null; }
    catch { return null; }
  })();

  // ── Data load ──────────────────────────────────────────────────────────────
  const load = useCallback(async () => {
    if (!userId) return;
    setLoading(true);

    const effectiveRange =
      period === "month" ? 30 :
      period === "year"  ? 365 : range;

    // Current window
    const { data, error } = await supabase
      .from("fitness_logs")
      .select("*")
      .eq("user_id", userId)
      .order("date", { ascending: false })
      .limit(effectiveRange);

    // Previous window (for comparison)
    const { data: prev } = await supabase
      .from("fitness_logs")
      .select("*")
      .eq("user_id", userId)
      .order("date", { ascending: false })
      .range(effectiveRange, effectiveRange * 2 - 1);

    if (!error && data) setLogs(data as FitnessLog[]);
    if (prev) setPrevLogs(prev as FitnessLog[]);
    setLoading(false);
  }, [userId, range, period]);

  useEffect(() => { load(); }, [load]);

  // ── Derived data ───────────────────────────────────────────────────────────

  const chartData = [...logs].reverse().map((e) => ({
    day:      new Date(e.date).toLocaleDateString("en", { weekday: "short" }),
    steps:    e.steps,
    calories: e.calories_burned,
    water:    e.water,
    workout:  e.workout,
    score:    calcScore(e),
  }));

  const goalHitDays   = logs.filter((e) => e.steps   >= STEP_GOAL ).length;
  const waterGoalDays = logs.filter((e) => e.water   >= WATER_GOAL).length;
  const workoutDays   = logs.filter((e) => e.workout >= 20        ).length;
  const calGoalDays   = logs.filter((e) => e.calories_consumed < CAL_MAX && e.calories_consumed > CAL_MIN).length;

  const avgScore = logs.length
    ? Math.round(logs.reduce((s, e) => s + calcScore(e), 0) / logs.length) : 0;

  const prevAvgScore = prevLogs.length
    ? Math.round(prevLogs.reduce((s, e) => s + calcScore(e), 0) / prevLogs.length) : 0;

  const scoreDelta    = prevAvgScore > 0 ? avgScore - prevAvgScore : 0;
  const scoreDeltaPct = prevAvgScore > 0 ? Math.round((scoreDelta / prevAvgScore) * 100) : 0;

  const avgSteps    = logs.length ? Math.round(logs.reduce((s, e) => s + e.steps,           0) / logs.length) : 0;
  const avgWater    = logs.length ? Math.round(logs.reduce((s, e) => s + e.water,           0) / logs.length) : 0;
  const avgWorkout  = logs.length ? Math.round(logs.reduce((s, e) => s + e.workout,         0) / logs.length) : 0;
  const avgCalBurn  = logs.length ? Math.round(logs.reduce((s, e) => s + e.calories_burned, 0) / logs.length) : 0;

  const totalSteps   = logs.reduce((s, e) => s + e.steps,           0);
  const totalCalBurn = logs.reduce((s, e) => s + e.calories_burned, 0);

  const bestDay  = logs.length ? logs.reduce((a, b) => calcScore(a) >= calcScore(b) ? a : b) : null;
  const worstDay = logs.length ? logs.reduce((a, b) => calcScore(a) <= calcScore(b) ? a : b) : null;

  const prSteps   = logs.length ? Math.max(...logs.map((e) => e.steps))           : 0;
  const prWorkout = logs.length ? Math.max(...logs.map((e) => e.workout))         : 0;
  const prCal     = logs.length ? Math.max(...logs.map((e) => e.calories_burned)) : 0;
  const prScore   = logs.length ? Math.max(...logs.map((e) => calcScore(e)))      : 0;

  const grade = healthGrade(avgScore);

  // Goal recommendations
  const recommendations: string[] = [];
  if (avgSteps   < STEP_GOAL)  recommendations.push(`Walk ${(STEP_GOAL  - avgSteps).toLocaleString()} more steps daily`);
  if (avgWater   < WATER_GOAL) recommendations.push(`Drink ${WATER_GOAL - avgWater} ml more water`);
  if (avgWorkout < 45)         recommendations.push(`Exercise ${45 - avgWorkout} more minutes per session`);
  if (avgCalBurn < BURN_GOAL)  recommendations.push(`Burn ${BURN_GOAL - avgCalBurn} more calories per day`);

  // Streak (last 7 entries with workout ≥ 20)
  const streakLogs = [...logs].slice(0, 7).reverse();

  if (loading) return <SkeletonPage />;

  return (
    <ProtectedRoute>
      <Layout>

        {/* ── Hero ── */}
        <section className="border-b border-border/60 bg-leaf/40">
          <div className="mx-auto max-w-7xl px-6 py-14">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full bg-card px-3 py-1.5 text-xs font-semibold shadow-soft">
                  <BarChart2 className="h-3.5 w-3.5 text-primary" /> Analytics
                </div>
                <h1 className="mt-4 font-display text-4xl font-bold tracking-tight md:text-5xl">
                  Your{" "}
                  <span className="text-gradient-leaf">performance</span>
                </h1>
                <p className="mt-2 text-sm text-muted-foreground">
                  {logs.length} sessions • last {
                    period === "week" ? `${range} days` :
                    period === "month" ? "30 days" : "365 days"
                  }
                </p>
              </div>

              {/* Controls row */}
              <div className="flex flex-wrap gap-2 items-center">
                {/* Period tabs */}
                <div className="inline-flex rounded-xl bg-card border border-border p-1 gap-0.5 shadow-soft">
                  {(["week", "month", "year"] as PeriodTab[]).map((p) => (
                    <button
                      key={p}
                      onClick={() => setPeriod(p)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition
                        ${period === p ? "gradient-leaf text-primary-foreground shadow" : "text-muted-foreground hover:text-foreground"}`}
                    >
                      {p}
                    </button>
                  ))}
                </div>

                {/* Day range (only in week mode) */}
                <AnimatePresence>
                  {period === "week" && (
                    <motion.div
                      initial={{ opacity: 0, width: 0 }}
                      animate={{ opacity: 1, width: "auto" }}
                      exit={{ opacity: 0, width: 0 }}
                      className="inline-flex rounded-xl bg-card border border-border p-1 gap-0.5 shadow-soft overflow-hidden"
                    >
                      {RANGE_OPTIONS.map((r) => (
                        <button
                          key={r.days}
                          onClick={() => setRange(r.days)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition
                            ${range === r.days ? "gradient-leaf text-primary-foreground shadow" : "text-muted-foreground hover:text-foreground"}`}
                        >
                          {r.label}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Export / Share */}
                <button
                  onClick={() => exportCSV(logs)}
                  title="Export CSV"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-semibold shadow-soft hover:bg-muted transition active:scale-95"
                >
                  <Download className="h-3.5 w-3.5" /> Export CSV
                </button>
                <button
                  onClick={() => shareReport(avgScore)}
                  title="Share report"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-semibold shadow-soft hover:bg-muted transition active:scale-95"
                >
                  <Share2 className="h-3.5 w-3.5" /> Share
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Empty state */}
        {logs.length === 0 && (
          <div className="mx-auto max-w-7xl px-6">
            <EmptyState />
          </div>
        )}

        {logs.length > 0 && (
          <>
            {/* ── Score banner ── */}
            <section className="mx-auto max-w-7xl px-6 py-8">
              <div className="rounded-3xl gradient-leaf p-6 text-primary-foreground shadow-pop md:flex md:items-center md:justify-between gap-6">
                <div className="flex items-center gap-5">
                  {/* Grade pill */}
                  <div className="hidden sm:flex flex-col items-center justify-center h-20 w-20 rounded-2xl bg-white/20 backdrop-blur shrink-0">
                    <span className="font-display text-3xl font-black leading-none">{grade.grade}</span>
                    <span className="text-[10px] opacity-80 mt-0.5">{grade.label}</span>
                  </div>
                  <div>
                    <div className="text-sm opacity-90">Average fitness score</div>
                    <div className="font-display text-5xl font-bold">
                      {avgScore}
                      <span className="text-2xl opacity-70">/100</span>
                    </div>
                    {/* Week-over-week delta */}
                    {prevLogs.length > 0 && (
                      <div className="mt-1 flex items-center gap-1.5 text-sm">
                        {scoreDelta >= 0
                          ? <TrendingUp className="h-4 w-4" />
                          : <TrendingDown className="h-4 w-4" />}
                        <span>
                          {scoreDelta >= 0 ? "+" : ""}{scoreDeltaPct}% vs previous period
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3 md:mt-0 md:grid-cols-4">
                  {[
                    { label: "Step goal",    value: `${pct(goalHitDays, logs.length)}%`   },
                    { label: "Water goal",   value: `${pct(waterGoalDays, logs.length)}%` },
                    { label: "Workout days", value: `${workoutDays}/${logs.length}`        },
                    { label: "Cal goal",     value: `${pct(calGoalDays, logs.length)}%`   },
                  ].map((s) => (
                    <div key={s.label} className="rounded-2xl bg-white/15 px-4 py-3 text-center backdrop-blur">
                      <div className="text-xs opacity-80">{s.label}</div>
                      <div className="font-display text-xl font-bold">{s.value}</div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* ── Averages row ── */}
            <section className="mx-auto max-w-7xl px-6 pb-6">
              <h2 className="mb-4 font-display text-xl font-semibold">Averages</h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <AvgChip icon={Footprints} label="Avg steps"    value={avgSteps.toLocaleString()}         sub={`${pct(goalHitDays, logs.length)}% hit goal`} />
                <AvgChip icon={Droplets}   label="Avg water"    value={`${(avgWater / 1000).toFixed(1)}L`} sub={`goal 2.5 L`}                               tone="zest" />
                <AvgChip icon={Dumbbell}   label="Avg workout"  value={`${avgWorkout} min`}                sub={`goal 45 min`}                              />
                <AvgChip icon={Flame}      label="Avg cal burn" value={`${avgCalBurn} kcal`}               sub={`goal ${BURN_GOAL} kcal`}                    tone="zest" />
              </div>
            </section>

            {/* ── Best & Worst Day ── */}
            {bestDay && worstDay && (
              <section className="mx-auto max-w-7xl px-6 pb-6 grid gap-4 sm:grid-cols-2">
                {/* Best */}
                <motion.div
                  initial={{ opacity: 0, x: -12 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  className="rounded-3xl bg-card p-6 shadow-soft border border-primary/20"
                >
                  <div className="flex items-center gap-2 mb-3">
                    <Trophy className="h-5 w-5 text-yellow-500" />
                    <span className="text-sm font-semibold text-muted-foreground">Best day</span>
                  </div>
                  <div className="font-display text-2xl font-bold">
                    {new Date(bestDay.date).toLocaleDateString("en", { weekday: "long", month: "short", day: "numeric" })}
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-sm">
                    <div><div className="text-muted-foreground text-xs">Steps</div><div className="font-bold">{bestDay.steps.toLocaleString()}</div></div>
                    <div><div className="text-muted-foreground text-xs">Workout</div><div className="font-bold">{bestDay.workout} min</div></div>
                    <div><div className="text-muted-foreground text-xs">Score</div><div className="font-bold text-primary">{calcScore(bestDay)}</div></div>
                  </div>
                </motion.div>

                {/* Worst */}
                <motion.div
                  initial={{ opacity: 0, x: 12 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  className="rounded-3xl bg-card p-6 shadow-soft border border-orange-400/20"
                >
                  <div className="flex items-center gap-2 mb-3">
                    <TrendingDown className="h-5 w-5 text-orange-400" />
                    <span className="text-sm font-semibold text-muted-foreground">Needs improvement</span>
                  </div>
                  <div className="font-display text-2xl font-bold">
                    {new Date(worstDay.date).toLocaleDateString("en", { weekday: "long", month: "short", day: "numeric" })}
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-sm">
                    <div><div className="text-muted-foreground text-xs">Steps</div><div className="font-bold">{worstDay.steps.toLocaleString()}</div></div>
                    <div><div className="text-muted-foreground text-xs">Workout</div><div className="font-bold">{worstDay.workout} min</div></div>
                    <div><div className="text-muted-foreground text-xs">Score</div><div className="font-bold text-orange-400">{calcScore(worstDay)}</div></div>
                  </div>
                </motion.div>
              </section>
            )}

            {/* ── Charts ── */}
            <section className="mx-auto max-w-7xl px-6 pb-6 grid gap-6 lg:grid-cols-2">
              <ChartCard title="Daily Steps"     subtitle={`vs ${STEP_GOAL.toLocaleString()} goal`}  data={chartData.map((d) => ({ day: d.day, value: d.steps,    goal: STEP_GOAL  }))} icon={Footprints} format={(v) => `${(v / 1000).toFixed(1)}k`}  maxVal={STEP_GOAL * 1.5} />
              <ChartCard title="Calories Burned" subtitle="daily burn"                               data={chartData.map((d) => ({ day: d.day, value: d.calories, goal: BURN_GOAL   }))} icon={Flame}      format={(v) => `${v}`}                        maxVal={700}             tone="zest" />
              <ChartCard title="Water Intake"    subtitle="vs 2.5 L goal"                           data={chartData.map((d) => ({ day: d.day, value: d.water,    goal: WATER_GOAL  }))} icon={Droplets}   format={(v) => `${(v / 1000).toFixed(1)}L`}   maxVal={WATER_GOAL * 1.4} />
              <ChartCard title="Fitness Score"   subtitle="out of 100"                              data={chartData.map((d) => ({ day: d.day, value: d.score,    goal: 80          }))} icon={Activity}   format={(v) => `${v}`}                        maxVal={100}             tone="zest" />
            </section>

            {/* ── Goal success rates (progress bars) ── */}
            <section className="mx-auto max-w-7xl px-6 pb-6">
              <h2 className="mb-4 font-display text-xl font-semibold">Goal success rate</h2>
              <div className="rounded-3xl bg-card p-6 shadow-soft grid gap-5 sm:grid-cols-2">
                {[
                  { label: "Step goal",    hit: goalHitDays,   icon: Footprints, tone: "primary" as const },
                  { label: "Water goal",   hit: waterGoalDays, icon: Droplets,   tone: "zest"    as const },
                  { label: "Workout goal", hit: workoutDays,   icon: Activity,   tone: "primary" as const },
                  { label: "Calorie goal", hit: calGoalDays,   icon: Flame,      tone: "zest"    as const },
                ].map((g) => {
                  const p = pct(g.hit, logs.length);
                  return (
                    <div key={g.label}>
                      <div className="flex items-center justify-between mb-1.5 text-sm">
                        <span className="flex items-center gap-1.5 font-medium">
                          <g.icon className="h-3.5 w-3.5 text-muted-foreground" /> {g.label}
                        </span>
                        <span className="font-bold tabular-nums">{p}%</span>
                      </div>
                      <ProgressBar value={p} tone={g.tone} />
                    </div>
                  );
                })}
              </div>
            </section>

            {/* ── Goal completion dots + streak ── */}
            <section className="mx-auto max-w-7xl px-6 pb-6">
              <h2 className="mb-4 font-display text-xl font-semibold">Workout streak</h2>
              <div className="rounded-3xl bg-card p-6 shadow-soft">
                <div className="flex items-center gap-2 mb-4">
                  <span className="text-2xl">🔥</span>
                  <span className="font-display text-xl font-bold">{workoutDays} active day{workoutDays !== 1 ? "s" : ""}</span>
                  <span className="text-muted-foreground text-sm">this period</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {streakLogs.map((l, i) => {
                    const active = l.workout >= 20;
                    return (
                      <div key={i} className="flex flex-col items-center gap-1.5">
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ delay: i * 0.06 }}
                          className={`grid h-10 w-10 place-items-center rounded-xl text-sm font-semibold transition
                            ${active
                              ? "gradient-leaf text-primary-foreground shadow"
                              : "bg-muted text-muted-foreground"
                            }`}
                        >
                          {active
                            ? <CheckCircle2 className="h-5 w-5" />
                            : <XCircle className="h-4 w-4 opacity-40" />}
                        </motion.div>
                        <span className="text-[10px] text-muted-foreground">
                          {new Date(l.date).toLocaleDateString("en", { weekday: "short" })}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* ── Personal records ── */}
            <section className="mx-auto max-w-7xl px-6 pb-6">
              <h2 className="mb-4 font-display text-xl font-semibold">Personal records</h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: "Highest steps",   value: prSteps.toLocaleString(),   icon: Footprints, tone: "primary" as const },
                  { label: "Longest workout", value: `${prWorkout} min`,          icon: Dumbbell,   tone: "primary" as const },
                  { label: "Most cal burned", value: `${prCal} kcal`,             icon: Flame,      tone: "zest"    as const },
                  { label: "Best score",      value: `${prScore}/100`,            icon: Trophy,     tone: "zest"    as const },
                ].map((r, i) => (
                  <motion.div
                    key={r.label}
                    initial={{ opacity: 0, scale: 0.95 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.07 }}
                    className="rounded-3xl bg-card p-5 shadow-soft text-center"
                  >
                    <span className={`mx-auto grid h-11 w-11 place-items-center rounded-2xl ${r.tone === "zest" ? "gradient-sun" : "gradient-leaf"} text-primary-foreground`}>
                      <r.icon className="h-5 w-5" />
                    </span>
                    <div className="mt-2 text-xs text-muted-foreground">{r.label}</div>
                    <div className="font-display text-2xl font-bold mt-0.5">{r.value}</div>
                  </motion.div>
                ))}
              </div>
            </section>

            {/* ── Weekly comparison ── */}
            {prevLogs.length > 0 && (
              <section className="mx-auto max-w-7xl px-6 pb-6">
                <h2 className="mb-4 font-display text-xl font-semibold">Period comparison</h2>
                <div className="rounded-3xl bg-card p-6 shadow-soft flex flex-col sm:flex-row items-center gap-6">
                  <div className="text-center flex-1">
                    <div className="text-xs text-muted-foreground mb-1">Previous</div>
                    <div className="font-display text-4xl font-bold text-muted-foreground">{prevAvgScore}</div>
                    <div className="text-xs text-muted-foreground mt-1">avg score</div>
                  </div>
                  <div className={`flex flex-col items-center gap-1 font-display text-3xl font-black ${scoreDelta >= 0 ? "text-primary" : "text-orange-400"}`}>
                    {scoreDelta >= 0 ? <TrendingUp className="h-8 w-8" /> : <TrendingDown className="h-8 w-8" />}
                    {scoreDelta >= 0 ? "+" : ""}{scoreDeltaPct}%
                    <span className="text-xs font-sans text-muted-foreground font-normal">change</span>
                  </div>
                  <div className="text-center flex-1">
                    <div className="text-xs text-muted-foreground mb-1">This period</div>
                    <div className="font-display text-4xl font-bold text-primary">{avgScore}</div>
                    <div className="text-xs text-muted-foreground mt-1">avg score</div>
                  </div>
                </div>
              </section>
            )}

            {/* ── Recommendations ── */}
            {recommendations.length > 0 && (
              <section className="mx-auto max-w-7xl px-6 pb-6">
                <h2 className="mb-4 font-display text-xl font-semibold">Recommendations</h2>
                <div className="rounded-3xl bg-card p-6 shadow-soft space-y-3">
                  {recommendations.map((r, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -8 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: i * 0.07 }}
                      className="flex items-start gap-3 text-sm"
                    >
                      <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full gradient-leaf text-primary-foreground text-[10px] font-bold">
                        {i + 1}
                      </span>
                      <span className="text-foreground/90">{r}</span>
                    </motion.div>
                  ))}
                </div>
              </section>
            )}

            {/* ── Summary ── */}
            <section className="mx-auto max-w-7xl px-6 pb-24">
              <h2 className="mb-4 font-display text-xl font-semibold">Summary</h2>
              <div className="rounded-3xl bg-card p-6 shadow-soft grid gap-2 sm:grid-cols-2">
                {[
                  { icon: "✅", text: `${goalHitDays} step goal${goalHitDays !== 1 ? "s" : ""} achieved` },
                  { icon: "💧", text: `${waterGoalDays} water goal${waterGoalDays !== 1 ? "s" : ""} hit` },
                  { icon: "📈", text: `Average score: ${avgScore}/100 (${grade.label})` },
                  { icon: "🔥", text: `${totalCalBurn.toLocaleString()} kcal burned total` },
                  { icon: "👟", text: `${totalSteps.toLocaleString()} steps walked total` },
                  { icon: "🏋️", text: `${workoutDays} workout session${workoutDays !== 1 ? "s" : ""} logged` },
                ].map((item, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0 }}
                    whileInView={{ opacity: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.05 }}
                    className="flex items-center gap-2.5 text-sm py-2 border-b border-border/50 last:border-0"
                  >
                    <span className="text-base leading-none">{item.icon}</span>
                    <span>{item.text}</span>
                  </motion.div>
                ))}
              </div>
            </section>
          </>
        )}

      </Layout>
    </ProtectedRoute>
  );
}