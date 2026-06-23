import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Footprints, Flame, Droplets, Activity,
  Calendar, TrendingUp, TrendingDown,
} from "lucide-react";
import { Layout } from "@/components/fitbite/Layout";
import { ProtectedRoute } from "@/components/fitbite/ProtectedRoute";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/fitness-history")({
  component: FitnessHistory,
  head: () => ({ meta: [{ title: "Fitness History — FitBite" }] }),
});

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

const STEP_GOAL  = 10000;
const WATER_GOAL = 2500;

function FitnessHistory() {
  const [logs,    setLogs]    = useState<FitnessLog[]>([]);
  const [loading, setLoading] = useState(true);

  const userId: string | null = (() => {
    try { return JSON.parse(localStorage.getItem("fitbiteUser") || "{}").id ?? null; }
    catch { return null; }
  })();

  useEffect(() => {
    async function load() {
      setLoading(true);
      const { data, error } = await supabase
        .from("fitness_logs")
        .select("*")
        .eq("user_id", userId)
        .order("date", { ascending: false })
        .limit(30);

      if (!error && data) setLogs(data as FitnessLog[]);
      else if (error) console.error("Failed to load fitness logs:", error.message);
      setLoading(false);
    }
    load();
  }, []);

  const avg = (fn: (e: FitnessLog) => number) =>
    logs.length ? Math.round(logs.reduce((s, e) => s + fn(e), 0) / logs.length) : 0;

  const avgSteps    = avg((e) => e.steps);
  const avgWater    = avg((e) => e.water);
  const avgBurned   = avg((e) => e.calories_burned);
  const workoutDays = logs.filter((e) => e.workout >= 20).length;

  const mid    = Math.floor(logs.length / 2);
  const recent = logs.slice(0, mid);
  const older  = logs.slice(mid);

  const halfAvg = (arr: FitnessLog[]) =>
    arr.length ? arr.reduce((s, e) => s + e.steps, 0) / arr.length : 0;

  const stepTrend =
    older.length && recent.length
      ? ((halfAvg(recent) - halfAvg(older)) / halfAvg(older)) * 100
      : 0;

  const hasData = logs.length > 0;

  return (
    <ProtectedRoute>
      <Layout>
        {/* ── Hero ── */}
        <section className="border-b border-border/60 bg-leaf/40">
          <div className="mx-auto max-w-7xl px-6 py-14">
            <div className="inline-flex items-center gap-2 rounded-full bg-card px-3 py-1.5 text-xs font-semibold shadow-soft">
              <Calendar className="h-3.5 w-3.5 text-primary" /> Fitness history
            </div>
            <h1 className="mt-4 font-display text-4xl font-bold tracking-tight md:text-5xl">
              Your <span className="text-primary">30-day</span> activity log
            </h1>
            <p className="mt-3 max-w-xl text-muted-foreground">
              Live data from Supabase. Log daily from the Fitness Tracker.
            </p>
          </div>
        </section>

        {loading && (
          <section className="mx-auto max-w-7xl px-6 py-20 text-center">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-3xl gradient-leaf text-primary-foreground shadow-soft mb-5 animate-pulse">
              <Calendar className="h-8 w-8" />
            </div>
            <p className="text-muted-foreground text-sm">Loading from Supabase…</p>
          </section>
        )}

        {!loading && !hasData && (
          <section className="mx-auto max-w-7xl px-6 py-20 text-center">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-3xl gradient-leaf text-primary-foreground shadow-soft mb-5">
              <Calendar className="h-8 w-8" />
            </div>
            <h2 className="font-display text-2xl font-bold">No history yet</h2>
            <p className="mt-2 text-muted-foreground max-w-sm mx-auto">
              Save at least one activity in the{" "}
              <Link to="/fitness-tracker" className="text-primary underline underline-offset-2">
                Fitness Tracker
              </Link>{" "}
              and your history will appear here automatically.
            </p>
          </section>
        )}

        {!loading && hasData && (
          <>
            <section className="mx-auto grid max-w-7xl gap-4 px-6 py-10 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { icon: Footprints, label: "Avg Daily Steps",    value: avgSteps.toLocaleString(),      sub: `Goal ${STEP_GOAL.toLocaleString()}`, pct: (avgSteps / STEP_GOAL) * 100,      tone: "leaf" },
                { icon: Droplets,   label: "Avg Water",          value: `${(avgWater / 1000).toFixed(1)} L`, sub: "Goal 2.5 L",                    pct: (avgWater / WATER_GOAL) * 100,     tone: "zest" },
                { icon: Flame,      label: "Avg Calories Burned", value: `${avgBurned} kcal`,            sub: "Per day",                           pct: Math.min((avgBurned / 500) * 100, 100), tone: "leaf" },
                { icon: Activity,   label: "Workout Days",        value: `${workoutDays} / ${logs.length}`, sub: "Active days logged",             pct: (workoutDays / logs.length) * 100, tone: "zest" },
              ].map((s, i) => (
                <motion.div
                  key={s.label}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.06 }}
                  className="rounded-3xl bg-card p-5 shadow-soft"
                >
                  <div className="flex items-center justify-between">
                    <span className={`grid h-10 w-10 place-items-center rounded-xl ${s.tone === "zest" ? "gradient-sun" : "gradient-leaf"} text-primary-foreground`}>
                      <s.icon className="h-5 w-5" />
                    </span>
                    <span className="text-xs text-muted-foreground">{s.sub}</span>
                  </div>
                  <div className="mt-3 text-sm text-muted-foreground">{s.label}</div>
                  <div className="font-display text-2xl font-bold">{s.value}</div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className={`h-full rounded-full ${s.tone === "zest" ? "gradient-sun" : "gradient-leaf"}`}
                      style={{ width: `${Math.min(100, s.pct)}%` }}
                    />
                  </div>
                </motion.div>
              ))}
            </section>

            {logs.length >= 4 && (
              <section className="mx-auto max-w-7xl px-6 pb-6">
                <div className="rounded-3xl bg-card p-5 shadow-soft flex items-center gap-3">
                  {stepTrend >= 0
                    ? <TrendingUp   className="h-5 w-5 shrink-0 text-primary" />
                    : <TrendingDown className="h-5 w-5 shrink-0 text-destructive" />
                  }
                  <p className="text-sm">
                    Your steps are{" "}
                    <span className={`font-semibold ${stepTrend >= 0 ? "text-primary" : "text-destructive"}`}>
                      {stepTrend >= 0 ? "+" : ""}{stepTrend.toFixed(1)}%
                    </span>{" "}
                    compared to your earlier entries.
                    {stepTrend < 0 ? " Try logging more walks this week!" : " Keep up the great work!"}
                  </p>
                </div>
              </section>
            )}

            <section className="mx-auto max-w-7xl px-6 pb-24">
              <h2 className="mb-5 font-display text-xl font-semibold">
                Daily log
                <span className="ml-2 text-sm font-normal text-muted-foreground">
                  ({logs.length} {logs.length === 1 ? "entry" : "entries"})
                </span>
              </h2>
              <div className="overflow-hidden rounded-3xl bg-card shadow-soft">
                <div className="grid grid-cols-6 gap-3 border-b border-border px-5 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <span className="col-span-1">Date</span>
                  <span className="text-right">Steps</span>
                  <span className="text-right">Workout</span>
                  <span className="text-right">Water</span>
                  <span className="text-right">Cal In</span>
                  <span className="text-right">Cal Burned</span>
                </div>
                <div className="divide-y divide-border/60 overflow-y-auto max-h-128">
                  {logs.map((e, i) => {
                    const date    = new Date(e.date);
                    const isFirst = i === 0;
                    return (
                      <motion.div
                        key={e.id}
                        initial={{ opacity: 0 }}
                        whileInView={{ opacity: 1 }}
                        viewport={{ once: true }}
                        transition={{ delay: Math.min(i * 0.02, 0.4) }}
                        className={`grid grid-cols-6 gap-3 px-5 py-3.5 text-sm ${isFirst ? "bg-leaf/30" : "hover:bg-muted/40"}`}
                      >
                        <div className="col-span-1">
                          <div className="font-medium">
                            {date.toLocaleDateString("en", { weekday: "short", month: "short", day: "numeric" })}
                          </div>
                          {isFirst && (
                            <div className="text-[10px] font-semibold uppercase text-primary">Latest</div>
                          )}
                        </div>
                        <Cell value={e.steps.toLocaleString()}           good={e.steps           >= STEP_GOAL}  />
                        <Cell value={`${e.workout} min`}                 good={e.workout         >= 20}         />
                        <Cell value={`${(e.water / 1000).toFixed(1)} L`} good={e.water           >= WATER_GOAL} />
                        <Cell value={`${e.calories_consumed} kcal`}      neutral                                />
                        <Cell value={`${e.calories_burned} kcal`}        good={e.calories_burned >= 300}        />
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            </section>
          </>
        )}
      </Layout>
    </ProtectedRoute>
  );
}

function Cell({ value, good, neutral }: { value: string; good?: boolean; neutral?: boolean }) {
  return (
    <div className={`text-right font-medium tabular-nums ${neutral ? "" : good ? "text-primary" : "text-muted-foreground"}`}>
      {value}
    </div>
  );
}