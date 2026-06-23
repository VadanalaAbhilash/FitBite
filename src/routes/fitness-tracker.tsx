import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import {
  Activity, Footprints, Ruler, Flame, Droplets, CheckCircle2, AlertCircle,
} from "lucide-react";
import { Layout } from "@/components/fitbite/Layout";
import { ProtectedRoute } from "@/components/fitbite/ProtectedRoute";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/fitness-tracker")({
  component: FitnessTracker,
  head: () => ({ meta: [{ title: "Fitness Tracker — FitBite" }] }),
});

type SaveStatus = "idle" | "saving" | "success" | "error";

const ACTIVITIES = [
  "Walking",
  "Running",
  "Gym",
  "Cycling",
  "Yoga",
  "Swimming",
  "Sports",
] as const;

type ActivityType = (typeof ACTIVITIES)[number];

function safeRead<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch { return null; }
}

function safeWrite(key: string, value: unknown): void {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

function calcEarned(steps: number, water: number, burned: number): number {
  return (
    Math.floor(steps  / 100) * 1 +
    Math.floor(water  / 100) * 2 +
    Math.floor(burned / 100) * 3
  );
}

function todayDateStr(): string {
  return new Date().toISOString().split("T")[0]; // "YYYY-MM-DD"
}

function FitnessTracker() {
  const [activity,         setActivity]         = useState<ActivityType>("Walking");
  const [steps,            setSteps]            = useState("");
  const [distance,         setDistance]         = useState("");
  const [workout,          setWorkout]          = useState("");
  const [caloriesBurned,   setCaloriesBurned]   = useState("");
  const [caloriesConsumed, setCaloriesConsumed] = useState("");
  const [water,            setWater]            = useState("");
  const [saveStatus,       setSaveStatus]       = useState<SaveStatus>("idle");
  const [errorMsg,         setErrorMsg]         = useState("");
  const [totalPoints,      setTotalPoints]      = useState(0);
  const [hasTodayEntry,    setHasTodayEntry]    = useState(false);
  const [loadingToday,     setLoadingToday]     = useState(true);

  const userData = safeRead<{ id?: string; name?: string; email?: string }>("fitbiteUser");
  const userId   = userData?.id ?? null;

  // ── Load today's existing entry (if any) straight from Supabase ──────────
  // This is what makes the form pre-fill with today's numbers so a second
  // save updates them instead of creating a duplicate row.
  useEffect(() => {
    async function loadToday() {
      setLoadingToday(true);

      if (!userId) {
        // No logged-in user id yet — fall back to whatever was cached locally
        const fitness = safeRead<Record<string, unknown>>("fitbiteFitness");
        if (fitness) {
          setActivity((fitness.activity as ActivityType) || "Walking");
          setSteps(String(fitness.steps ?? ""));
          setDistance(String(fitness.distance ?? ""));
          setWorkout(String(fitness.workout ?? ""));
          setCaloriesBurned(String(fitness.caloriesBurned ?? ""));
          setCaloriesConsumed(String(fitness.caloriesConsumed ?? ""));
          setWater(String(fitness.water ?? ""));
        }
        setTotalPoints(Number(localStorage.getItem("fitbitePoints") || 0));
        setLoadingToday(false);
        return;
      }

      const { data, error } = await supabase
        .from("fitness_logs")
        .select("*")
        .eq("user_id", userId)
        .eq("log_date", todayDateStr())
        .maybeSingle();

      if (error) {
        console.error("Failed to load today's entry:", error.message);
      }

      if (data) {
        setHasTodayEntry(true);
        setActivity((data.activity as ActivityType) || "Walking");
        setSteps(String(data.steps ?? ""));
        setDistance(String(data.distance ?? ""));
        setWorkout(String(data.workout ?? ""));
        setCaloriesBurned(String(data.calories_burned ?? ""));
        setCaloriesConsumed(String(data.calories_consumed ?? ""));
        setWater(String(data.water ?? ""));
      } else {
        setHasTodayEntry(false);
      }

      const { data: rewardRow } = await supabase
        .from("rewards")
        .select("total_points")
        .eq("user_id", userId)
        .maybeSingle();

      setTotalPoints(rewardRow?.total_points ?? Number(localStorage.getItem("fitbitePoints") || 0));
      setLoadingToday(false);
    }

    loadToday();
  }, [userId]);

  const saveFitness = async () => {
    setSaveStatus("saving");
    setErrorMsg("");

    const numSteps    = Number(steps)    || 0;
    const numWater    = Number(water)    || 0;
    const numBurned   = Number(caloriesBurned)   || 0;
    const numConsumed = Number(caloriesConsumed) || 0;
    const numWorkout  = Number(workout)  || 0;
    const numDistance = Number(distance) || 0;
    const earned      = calcEarned(numSteps, numWater, numBurned);

    // ── Upsert: one row per (user_id, log_date). If today's row already
    // exists, this UPDATEs it. If not, it INSERTs a new one. Either way,
    // logging twice in the same day never creates a duplicate row. ──────────
    const { data: savedRow, error: fitnessError } = await supabase
      .from("fitness_logs")
      .upsert(
        {
          user_id:           userId,
          log_date:          todayDateStr(),
          activity,
          steps:             numSteps,
          distance:          numDistance,
          workout:           numWorkout,
          calories_burned:   numBurned,
          calories_consumed: numConsumed,
          water:             numWater,
          points_earned:     earned,
        },
        { onConflict: "user_id,log_date" }
      )
      .select()
      .single();

    if (fitnessError) {
      setErrorMsg(`${fitnessError.code ?? "ERROR"} — ${fitnessError.message}`);
      setSaveStatus("error");
      return;
    }

    // ── Recalculate total reward points correctly. ──────────────────────────
    // Because today's row was upserted (not always inserted), we can't just
    // add `earned` to the running total — that would double-count if this is
    // an edit. Instead: total = (previous total) - (points this row had
    // before this save) + (points this row has now).
    const previousPointsForToday = hasTodayEntry
      ? Number(localStorage.getItem("fitbiteTodayPoints") || 0)
      : 0;

    if (userId) {
      const { data: rewardRow } = await supabase
        .from("rewards")
        .select("total_points")
        .eq("user_id", userId)
        .maybeSingle();

      const currentTotal = rewardRow?.total_points ?? 0;
      const newTotal      = Math.max(0, currentTotal - previousPointsForToday) + earned;

      await supabase
        .from("rewards")
        .upsert(
          { user_id: userId, total_points: newTotal },
          { onConflict: "user_id" }
        );

      setTotalPoints(newTotal);
      localStorage.setItem("fitbitePoints", String(newTotal));
    } else {
      const currentTotal = Number(localStorage.getItem("fitbitePoints") || 0);
      const newTotal      = Math.max(0, currentTotal - previousPointsForToday) + earned;
      setTotalPoints(newTotal);
      localStorage.setItem("fitbitePoints", String(newTotal));
    }

    localStorage.setItem("fitbitePointsDate",  todayDateStr());
    localStorage.setItem("fitbiteTodayPoints", String(earned));
    setHasTodayEntry(true);

    // ── Optional BMI snapshot, unchanged from before ─────────────────────────
    const bmiData = safeRead<{ bmi: number; category: string; height: number; weight: number }>("fitbiteBMI");
    if (userId && bmiData) {
      await supabase
        .from("bmi_records")
        .insert([{
          user_id:   userId,
          bmi:       bmiData.bmi,
          category:  bmiData.category,
          height_cm: bmiData.height,
          weight_kg: bmiData.weight,
        }]);
    }

    safeWrite("fitbiteFitness", {
      activity, steps: numSteps, distance: numDistance, workout: numWorkout,
      caloriesBurned: numBurned, caloriesConsumed: numConsumed,
      water: numWater, updatedAt: new Date().toLocaleString(),
    });

    setSaveStatus("success");
    setTimeout(() => setSaveStatus("idle"), 3000);
  };

  const numberFields = [
    { icon: Footprints, label: "Daily Steps",       placeholder: "e.g. 8000", value: steps,            onChange: setSteps,            unit: "steps" },
    { icon: Ruler,      label: "Distance Walked",   placeholder: "e.g. 5.2",  value: distance,         onChange: setDistance,         unit: "km"    },
    { icon: Activity,   label: "Workout Duration",  placeholder: "e.g. 45",   value: workout,          onChange: setWorkout,          unit: "min"   },
    { icon: Flame,      label: "Calories Burned",   placeholder: "e.g. 350",  value: caloriesBurned,   onChange: setCaloriesBurned,   unit: "kcal"  },
    { icon: Flame,      label: "Calories Consumed", placeholder: "e.g. 1800", value: caloriesConsumed, onChange: setCaloriesConsumed, unit: "kcal"  },
    { icon: Droplets,   label: "Water Intake",      placeholder: "e.g. 2000", value: water,            onChange: setWater,            unit: "ml"    },
  ] as const;

  const isSaving = saveStatus === "saving";

  return (
    <ProtectedRoute>
      <Layout>
        <section className="border-b border-border/60 bg-leaf/40">
          <div className="mx-auto max-w-7xl px-6 py-14">
            <h1 className="font-display text-4xl font-bold tracking-tight md:text-5xl">
              Fitness <span className="text-primary">Tracker</span>
            </h1>
            <p className="mt-3 max-w-xl text-muted-foreground">
              Log your daily activity to update your Dashboard, Rewards and Analytics.
            </p>
            {totalPoints > 0 && (
              <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-card px-4 py-2 text-sm font-semibold shadow-soft">
                🏆 Total reward points:{" "}
                <span className="text-primary">{totalPoints.toLocaleString()} pts</span>
              </div>
            )}
            {hasTodayEntry && !loadingToday && (
              <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-zest/10 px-3 py-1.5 text-xs font-semibold text-zest">
                You've already logged today — saving again will update today's entry, not duplicate it.
              </div>
            )}
          </div>
        </section>

        <section className="mx-auto max-w-2xl px-6 py-12">
          <div className="rounded-3xl bg-card p-6 shadow-soft space-y-5">

            {/* Activity type dropdown */}
            <div>
              <label className="mb-1.5 flex items-center gap-2 text-sm font-medium">
                <Activity className="h-4 w-4 text-primary" />
                Activity Type
              </label>
              <select
                value={activity}
                disabled={isSaving || loadingToday}
                onChange={(e) => setActivity(e.target.value as ActivityType)}
                className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary disabled:opacity-50"
              >
                {ACTIVITIES.map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </div>

            {numberFields.map((f) => (
              <div key={f.label}>
                <label className="mb-1.5 flex items-center gap-2 text-sm font-medium">
                  <f.icon className="h-4 w-4 text-primary" />
                  {f.label}
                </label>
                <div className="relative">
                  <input
                    type="number" min="0" placeholder={f.placeholder}
                    value={f.value} disabled={isSaving || loadingToday}
                    onChange={(e) => (f.onChange as (v: string) => void)(e.target.value)}
                    className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 pr-14 text-sm outline-none focus:border-primary disabled:opacity-50"
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                    {f.unit}
                  </span>
                </div>
              </div>
            ))}

            <div className="pt-2 flex flex-wrap items-center gap-4">
              <button
                onClick={saveFitness} disabled={isSaving || loadingToday}
                className="rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-transform hover:scale-[1.02] disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:scale-100"
              >
                {isSaving ? "Saving…" : hasTodayEntry ? "Update Today's Activity" : "Save Activity"}
              </button>
              {saveStatus === "success" && (
                <span className="flex items-center gap-1.5 text-sm font-medium text-primary">
                  <CheckCircle2 className="h-4 w-4" /> Saved successfully!
                </span>
              )}
              {saveStatus === "error" && (
                <span className="flex items-center gap-1.5 text-sm font-medium text-destructive">
                  <AlertCircle className="h-4 w-4" /> {errorMsg || "Something went wrong."}
                </span>
              )}
            </div>
          </div>

          <div className="mt-4 rounded-2xl bg-card px-5 py-4 shadow-soft text-xs text-muted-foreground space-y-1">
            <div className="font-semibold text-foreground mb-2">How points are earned</div>
            <div>🦶 1 pt per 100 steps</div>
            <div>💧 2 pts per 100 ml water</div>
            <div>🔥 3 pts per 100 kcal burned</div>
            <div className="pt-1 text-primary font-medium">
              Points accumulate daily and never reset. Editing today's entry recalculates
              today's points instead of adding on top.
            </div>
          </div>
        </section>
      </Layout>
    </ProtectedRoute>
  );
}