// ─── src/routes/register.tsx ─────────────────────────────────────────────────
import { useState, useMemo } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { AuthCard, Field } from "@/components/fitbite/AuthCard";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/register")({
  component: Register,
  head: () => ({ meta: [{ title: "Sign up — FitBite" }] }),
});

const GOALS = [
  "Weight Loss",
  "Weight Gain",
  "Muscle Building",
  "Maintain Fitness",
  "Diabetic Diet",
  "High Protein",
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type PasswordStrength = "weak" | "medium" | "strong";

export function getPasswordStrength(pw: string): PasswordStrength | null {
  if (!pw) return null;
  let score = 0;
  if (pw.length >= 6)  score++;
  if (pw.length >= 10) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  if (score <= 1) return "weak";
  if (score <= 3) return "medium";
  return "strong";
}

export const STRENGTH_STYLES: Record<
  PasswordStrength,
  { label: string; className: string; barClass: string }
> = {
  weak:   { label: "Weak",   className: "text-destructive", barClass: "bg-destructive w-1/3" },
  medium: { label: "Medium", className: "text-zest",        barClass: "bg-zest w-2/3"        },
  strong: { label: "Strong", className: "text-primary",     barClass: "bg-primary w-full"    },
};

function Register() {
  const nav = useNavigate();

  const [name,            setName]            = useState("");
  const [email,           setEmail]           = useState("");
  const [password,        setPassword]        = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword,    setShowPassword]    = useState(false);
  const [showConfirm,     setShowConfirm]     = useState(false);
  const [goal,            setGoal]            = useState(GOALS[0]);
  const [age,             setAge]             = useState("");
  const [phone,           setPhone]           = useState("");
  const [heightCm,        setHeightCm]        = useState("");
  const [weightKg,        setWeightKg]        = useState("");
  const [error,           setError]           = useState("");
  const [loading,         setLoading]         = useState(false);

  const strength = useMemo(() => getPasswordStrength(password), [password]);

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const cleanName  = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();

    // ── Validation ────────────────────────────────────────────────────────
    if (!cleanName) {
      setError("Name is required.");
      return;
    }
    if (!EMAIL_REGEX.test(cleanEmail)) {
      setError("Enter a valid email address.");
      return;
    }
    if (cleanPhone && cleanPhone.length !== 10) {
      setError("Enter a valid 10-digit mobile number.");
      return;
    }
    if (heightCm && Number(heightCm) < 100) {
      setError("Height must be at least 100 cm.");
      return;
    }
    if (weightKg && Number(weightKg) < 20) {
      setError("Weight must be at least 20 kg.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      // ── 1. Create the Supabase Auth account ───────────────────────────
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email:    cleanEmail,
        password: password,
      });

      // DEV: verify Supabase returns the user correctly
      console.log("[register] authData:", authData);

      if (authError) {
        // Change 3: safe fallback if message is undefined
        setError(authError.message ?? "Registration failed.");
        return;
      }

      if (!authData.user) {
        setError("Registration failed. Please try again.");
        return;
      }

      // ── 2. Insert the profile row keyed to the auth user's id ─────────
      // Password intentionally omitted — Supabase Auth owns that.
      const { data: newUser, error: insertErr } = await supabase
        .from("users")
        .insert({
          id:        authData.user.id,
          name:      cleanName,
          email:     cleanEmail,
          goal:      goal      || null,
          age:       age       ? Number(age)       : null,
          phone:     cleanPhone || null,
          height_cm: heightCm  ? Number(heightCm)  : null,
          weight_kg: weightKg  ? Number(weightKg)  : null,
        })
        .select("id, name, email, goal, age, phone, height_cm, weight_kg")
        .single();

      if (insertErr || !newUser) {
        console.error("[register] users insert error:", insertErr?.message);
        setError("Registration failed. Please try again.");
        return;
      }

      // ── 3. Create rewards row so dashboard never hits a missing row ────
      const { error: rewardErr } = await supabase
        .from("rewards")
        .insert({ user_id: newUser.id, total_points: 0 });
      if (rewardErr) {
        console.warn("[register] Could not create rewards row:", rewardErr);
      }

      // ── 4. Clear any stale data from a previous session ───────────────
      [
        "fitbiteFitness", "fitbiteHistory", "fitbiteBMI",
        "fitbitePoints",  "fitbitePointsDate",
        "fitbiteTodayPoints", "fitbiteUsedCoupons",
      ].forEach((k) => localStorage.removeItem(k));

      // ── 5. Persist profile in localStorage (password never stored) ────
      localStorage.setItem("fitbiteUser", JSON.stringify({
        id:       newUser.id,
        name:     newUser.name,
        email:    newUser.email,
        goal:     newUser.goal      ?? null,
        age:      newUser.age       ?? null,
        phone:    newUser.phone     ?? null,
        heightCm: newUser.height_cm ?? null,
        weightKg: newUser.weight_kg ?? null,
      }));
      localStorage.setItem("fitbitePoints", "0");

      // ── 6. Route based on whether Supabase issued a live session ──────
      // If "Confirm email" is ON in your Supabase project, authData.session
      // will be null here and we must send the user to /login to wait for
      // verification. If it is OFF (or auto-confirmed), we get a real
      // session and can go straight to the dashboard.
      const { data: sessionData } = await supabase.auth.getSession();

      if (sessionData.session) {
        // Email confirmation disabled / instantly confirmed
        localStorage.setItem("isLoggedIn", "true");
        nav({ to: "/dashboard" });
      } else {
        // Email confirmation required — do NOT mark as logged in yet
        alert(
          "Registration successful! Please check your email and verify your address before logging in.",
        );
        nav({ to: "/login" });
      }
    } catch (err) {
      console.error("[register] Unexpected error:", err);
      setError("Unexpected error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthCard
      title="Create your FitBite account"
      subtitle="Set your goal and we'll personalise your meals and dashboard."
      footer={
        <>
          Already a member?{" "}
          <Link to="/login" className="font-semibold text-primary hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleRegister} className="space-y-4">
        {error && (
          <div className="rounded-xl bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
            {error}
          </div>
        )}

        <Field
          label="Full name" placeholder="Alex Carter" required disabled={loading}
          value={name} onChange={(e) => setName(e.target.value)}
        />
        <Field
          label="Email" type="email" placeholder="you@email.com" required disabled={loading}
          value={email} onChange={(e) => setEmail(e.target.value)}
        />

        <div className="grid grid-cols-2 gap-3">
          <Field
            label="Age" type="number" placeholder="28" min={10} max={100} disabled={loading}
            value={age} onChange={(e) => setAge(e.target.value)}
          />
          <Field
            label="Phone" type="tel" placeholder="9876543210" disabled={loading}
            value={phone} onChange={(e) => setPhone(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field
            label="Height (cm)" type="number" placeholder="172" min={100} max={250} disabled={loading}
            value={heightCm} onChange={(e) => setHeightCm(e.target.value)}
          />
          <Field
            label="Weight (kg)" type="number" placeholder="68" min={20} max={300} disabled={loading}
            value={weightKg} onChange={(e) => setWeightKg(e.target.value)}
          />
        </div>

        <label className="block">
          <span className="mb-1.5 block text-sm font-medium">Fitness goal</span>
          <select
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            disabled={loading}
            className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary disabled:opacity-60"
          >
            {GOALS.map((g) => <option key={g}>{g}</option>)}
          </select>
        </label>

        {/* Password */}
        <div>
          <label className="mb-1.5 block text-sm font-medium">Password (min 6 chars)</label>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              required
              className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 pr-10 text-sm outline-none focus:border-primary disabled:opacity-60"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              disabled={loading}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors disabled:opacity-60"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {strength && (
            <div className="mt-1.5">
              <div className="h-1 overflow-hidden rounded-full bg-muted">
                <div className={`h-full rounded-full transition-all ${STRENGTH_STYLES[strength].barClass}`} />
              </div>
              <span className={`mt-1 text-xs font-medium ${STRENGTH_STYLES[strength].className}`}>
                {STRENGTH_STYLES[strength].label}
              </span>
            </div>
          )}
        </div>

        {/* Confirm password */}
        <div>
          <label className="mb-1.5 block text-sm font-medium">Confirm password</label>
          <div className="relative">
            <input
              type={showConfirm ? "text" : "password"}
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={loading}
              required
              className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 pr-10 text-sm outline-none focus:border-primary disabled:opacity-60"
            />
            <button
              type="button"
              onClick={() => setShowConfirm((v) => !v)}
              disabled={loading}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors disabled:opacity-60"
              aria-label={showConfirm ? "Hide password" : "Show password"}
            >
              {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {confirmPassword && password !== confirmPassword && (
            <p className="mt-1 text-xs font-medium text-destructive">Passwords do not match</p>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center rounded-full bg-primary py-2.5 text-sm font-semibold text-primary-foreground transition-transform hover:scale-[1.02] disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Creating account…
            </>
          ) : (
            "Create account"
          )}
        </button>
      </form>
    </AuthCard>
  );
}