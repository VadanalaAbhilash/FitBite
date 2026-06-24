// ─── src/routes/bmi-calculator.tsx ──────────────────────────────────────────
// FINAL FIX:
//   ✅ Saves BMI using users-table id (from "users" table, matched by email)
//      — same id that profile.tsx uses to query bmi_records
//   ✅ Upsert with .limit(1) + array index — safe even with duplicate rows
//   ✅ Loads BMI on mount using same users-table id
//   ✅ Dispatches "fitbite-bmi-updated" so Profile refreshes without reload
//   ✅ localStorage cache kept as fallback

import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { Heart, Activity, CheckCircle2, AlertCircle } from "lucide-react";
import { Layout } from "@/components/fitbite/Layout";
import { ProtectedRoute } from "@/components/fitbite/ProtectedRoute";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/bmi-calculator")({
  component: BmiPage,
  head: () => ({ meta: [{ title: "BMI Calculator — FitBite" }] }),
});

type SaveStatus = "idle" | "saving" | "success" | "error";

// ─── Resolve the users-table id that Profile also uses ───────────────────────
// Strategy (in order):
//   1. supabase.auth.getUser() → look up users table by email → users.id
//   2. localStorage fitbiteUser.id as fallback
// This guarantees the same id is used for both INSERT and SELECT.

async function resolveUserId(): Promise<string | null> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (user?.email) {
      const { data: row } = await supabase
        .from("users")
        .select("id")
        .eq("email", user.email)
        .maybeSingle();
      if (row?.id) return row.id;
    }
  } catch { /* fall through */ }

  // Fallback: localStorage (legacy sessions)
  try {
    const raw = localStorage.getItem("fitbiteUser");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.id) return parsed.id;
    }
  } catch { /* ignore */ }

  return null;
}

function BmiPage() {
  const [height,     setHeight]     = useState(170);
  const [weight,     setWeight]     = useState(68);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [errorMsg,   setErrorMsg]   = useState("");

  // ── Load saved BMI on mount ──────────────────────────────────────────────

  useEffect(() => {
    (async () => {
      try {
        const userId = await resolveUserId();

        if (userId) {
          const { data } = await supabase
            .from("bmi_records")
            .select("height_cm, weight_kg")
            .eq("user_id", userId)
            .order("created_at", { ascending: false })
            .limit(1);

          const bmiRow = data?.[0];
          if (bmiRow) {
            setHeight(bmiRow.height_cm);
            setWeight(bmiRow.weight_kg);
            return; // Supabase loaded — skip localStorage
          }
        }

        // Fallback: localStorage cache
        const raw = localStorage.getItem("fitbiteBMI");
        if (raw) {
          const saved = JSON.parse(raw);
          if (saved.height) setHeight(Number(saved.height));
          if (saved.weight) setWeight(Number(saved.weight));
        }
      } catch { /* sliders stay at defaults */ }
    })();
  }, []);

  // ── BMI calculation ──────────────────────────────────────────────────────

  const bmi = weight / Math.pow(height / 100, 2);

  let cat    = "Normal";
  let color  = "text-primary";
  let advice = "Maintain with balanced meals and 30 min daily activity.";

  if (bmi < 18.5) {
    cat    = "Underweight";
    color  = "text-blue-500";
    advice = "Aim for nutrient-dense, calorie-rich healthy meals and strength training.";
  } else if (bmi >= 25 && bmi < 30) {
    cat    = "Overweight";
    color  = "text-zest";
    advice = "Focus on lower-calorie, high-fiber meals and increase daily steps.";
  } else if (bmi >= 30) {
    cat    = "Obese";
    color  = "text-destructive";
    advice = "Talk to a coach. Start with high-protein low-cal meals and walking routines.";
  }

  // ── Save BMI ─────────────────────────────────────────────────────────────

  const saveBMI = async () => {
    setSaveStatus("saving");
    setErrorMsg("");

    const bmiValue = parseFloat(bmi.toFixed(1));

    // Always write localStorage as quick cache
    localStorage.setItem("fitbiteBMI", JSON.stringify({
      bmi: bmiValue, category: cat, height, weight,
      updatedAt: new Date().toLocaleString(),
    }));

    // ── Resolve the users-table id ──────────────────────────────────────
    const userId = await resolveUserId();

    if (!userId) {
      // Not logged in — saved locally only
      setSaveStatus("success");
      setTimeout(() => setSaveStatus("idle"), 3000);
      return;
    }

    const payload = {
      bmi:       bmiValue,
      category:  cat,
      height_cm: height,
      weight_kg: weight,
    };

    // ── Upsert: safe even when duplicate rows exist ─────────────────────
    // Fetch the most recent record; if one exists, update it; else insert.
    const { data: rows } = await supabase
      .from("bmi_records")
      .select("id")
      .eq("user_id", userId)
      .order("recorded_at", { ascending: false })
      .limit(1);

    const existingId = rows?.[0]?.id ?? null;
    let saveError: { message: string; code?: string } | null = null;

    if (existingId) {
      const { error } = await supabase
        .from("bmi_records")
        .update({ ...payload, recorded_at: new Date().toISOString() })
        .eq("id", existingId);
      saveError = error;
    } else {
      const { error } = await supabase
        .from("bmi_records")
        .insert([{ user_id: userId, ...payload }]);
      saveError = error;
    }

    if (saveError) {
      console.error("BMI save error:", saveError.message);
      setErrorMsg(`${saveError.code ?? "ERROR"} — ${saveError.message}`);
      setSaveStatus("error");
      return;
    }

    // Tell the Profile page to refresh its BMI section
    window.dispatchEvent(new Event("fitbite-bmi-updated"));

    setSaveStatus("success");
    setTimeout(() => setSaveStatus("idle"), 3000);
  };

  const isSaving = saveStatus === "saving";

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <ProtectedRoute>
      <Layout>
        <section className="border-b border-border/60 bg-leaf/40">
          <div className="mx-auto max-w-7xl px-6 py-14">
            <h1 className="font-display text-4xl font-bold tracking-tight md:text-5xl">
              Know your <span className="text-gradient-leaf">BMI</span>
            </h1>
            <p className="mt-3 max-w-xl text-muted-foreground">
              Calculate your Body Mass Index and get tailored meal recommendations.
            </p>
          </div>
        </section>

        <section className="mx-auto grid max-w-5xl gap-6 px-6 py-12 md:grid-cols-2">

          {/* ── Sliders ── */}
          <div className="rounded-3xl bg-card p-6 shadow-soft">
            <h2 className="font-display text-xl font-semibold">Your measurements</h2>
            <div className="mt-6 space-y-6">
              <div>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">Height</span>
                  <span className="font-display text-lg font-bold">{height} cm</span>
                </div>
                <input
                  type="range" min={120} max={220} value={height}
                  onChange={(e) => setHeight(+e.target.value)}
                  className="mt-2 w-full accent-[oklch(0.52_0.14_145)]"
                />
              </div>
              <div>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">Weight</span>
                  <span className="font-display text-lg font-bold">{weight} kg</span>
                </div>
                <input
                  type="range" min={35} max={150} value={weight}
                  onChange={(e) => setWeight(+e.target.value)}
                  className="mt-2 w-full accent-[oklch(0.52_0.14_145)]"
                />
              </div>
            </div>
          </div>

          {/* ── Result card ── */}
          <div className="rounded-3xl gradient-leaf p-8 text-primary-foreground shadow-pop">
            <Heart className="h-7 w-7" />
            <div className="mt-4 text-sm opacity-90">Your BMI</div>
            <div className="font-display text-6xl font-bold">{bmi.toFixed(1)}</div>
            <div className={`mt-2 inline-flex rounded-full bg-background/20 px-3 py-1 text-sm font-semibold backdrop-blur ${color}`}>
              {cat}
            </div>
            <p className="mt-5 text-sm opacity-95">{advice}</p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                onClick={saveBMI}
                disabled={isSaving}
                className="rounded-full bg-white px-5 py-2 text-sm font-semibold text-green-700 hover:bg-gray-100 disabled:opacity-60 disabled:cursor-not-allowed transition-transform hover:scale-[1.02]"
              >
                {isSaving ? "Saving…" : "Save BMI"}
              </button>
              {saveStatus === "success" && (
                <span className="flex items-center gap-1.5 text-sm font-semibold">
                  <CheckCircle2 className="h-4 w-4" /> Saved!
                </span>
              )}
              {saveStatus === "error" && (
                <span className="flex items-center gap-1.5 text-sm font-semibold text-red-200">
                  <AlertCircle className="h-4 w-4" /> {errorMsg}
                </span>
              )}
            </div>
          </div>
        </section>

        {/* ── BMI Range Table ── */}
        <section className="mx-auto max-w-5xl px-6 pb-20">
          <div className="rounded-3xl bg-card p-6 shadow-soft">
            <div className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-primary" />
              <h3 className="font-display text-lg font-semibold">BMI ranges</h3>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-4">
              {[
                { name: "Underweight", v: "< 18.5",      col: "text-blue-500"    },
                { name: "Normal",      v: "18.5 – 24.9",  col: "text-primary"     },
                { name: "Overweight",  v: "25 – 29.9",    col: "text-zest"        },
                { name: "Obese",       v: "≥ 30",         col: "text-destructive" },
              ].map((r) => (
                <div
                  key={r.name}
                  className={`rounded-2xl border p-4 ${r.name === cat ? "border-primary bg-leaf/40" : "border-border"}`}
                >
                  <div className={`text-xs font-semibold uppercase tracking-wider ${r.col}`}>
                    {r.name}
                  </div>
                  <div className="mt-1 font-display text-lg font-bold">{r.v}</div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </Layout>
    </ProtectedRoute>
  );
}