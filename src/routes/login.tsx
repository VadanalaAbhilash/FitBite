// ─── src/routes/login.tsx ────────────────────────────────────────────────────
import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { AuthCard, Field } from "@/components/fitbite/AuthCard";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/login")({
  component: Login,
  head: () => ({ meta: [{ title: "Login — FitBite" }] }),
});

const REMEMBER_KEY = "fitbiteRememberedEmail";
const EMAIL_REGEX  = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Clear stale fitness data before restoring the logged-in user's data
function clearFitnessStorage() {
  const keysToRemove = [
    "fitbiteFitness",
    "fitbiteHistory",
    "fitbiteBMI",
    "fitbitePoints",
    "fitbitePointsDate",
    "fitbiteTodayPoints",
    "fitbiteUsedCoupons",
  ];
  keysToRemove.forEach((k) => localStorage.removeItem(k));
}

function Login() {
  const nav = useNavigate();

  const [email,        setEmail]        = useState(() => localStorage.getItem(REMEMBER_KEY) ?? "");
  const [password,     setPassword]     = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe,   setRememberMe]   = useState(() => !!localStorage.getItem(REMEMBER_KEY));
  const [error,        setError]        = useState("");
  const [loading,       setLoading]      = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const cleanEmail = email.trim().toLowerCase();

    if (!EMAIL_REGEX.test(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    setLoading(true);

    try {
      // ── 1. Authenticate via Supabase Auth ───────────────────────────────
      const { data: authData, error: authError } =
        await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

      if (authError) {
        setError(authError.message);
        return;
      }

      if (!authData.user) {
        setError("Login failed.");
        return;
      }

      // ── 2. Load this user's profile from the users table ────────────────
      const { data: user, error: profileError } = await supabase
        .from("users")
        .select("id, name, email, goal, age, phone, height_cm, weight_kg")
        .eq("id", authData.user.id)
        .single();

      if (profileError || !user) {
        setError("Unable to load your profile.");
        return;
      }

      // ── 3. Clear any stale data from a previous account ─────────────────
      clearFitnessStorage();

      // ── 4. Fetch this user's reward points (non-fatal if it fails) ─────
      // A failure here shouldn't block a successful login — the user
      // already proved their identity; they just see 0 points until the
      // dashboard's own fetch retries.
      let restoredPoints = 0;
      try {
        const { data: rewardRow } = await supabase
          .from("rewards")
          .select("total_points")
          .eq("user_id", user.id)
          .maybeSingle();
        if (rewardRow?.total_points != null) {
          restoredPoints = rewardRow.total_points;
        }
      } catch (rewardErr) {
        console.warn("Could not fetch reward points at login:", rewardErr);
      }

      // ── 5. Remember-me: persist only the email, never the password ─────
      if (rememberMe) {
        localStorage.setItem(REMEMBER_KEY, user.email);
      } else {
        localStorage.removeItem(REMEMBER_KEY);
      }

      // ── 6. Restore profile + points to localStorage ─────────────────────
      // Note: password is intentionally NOT stored here.
      localStorage.setItem("fitbiteUser", JSON.stringify({
        id:       user.id,
        name:     user.name,
        email:    user.email,
        goal:     user.goal      ?? null,
        age:      user.age       ?? null,
        phone:    user.phone     ?? null,
        heightCm: user.height_cm ?? null,
        weightKg: user.weight_kg ?? null,
      }));

      // ── 7. Confirm the Supabase Auth session is active before flagging
      //      the app as logged in ─────────────────────────────────────────
      const { data: session } = await supabase.auth.getSession();
      if (session.session) {
        localStorage.setItem("isLoggedIn", "true");
      }

      localStorage.setItem("fitbitePoints", String(restoredPoints));

      nav({ to: "/dashboard" });
    } catch (err) {
      console.error("Unexpected login error:", err);
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard
      title="Welcome back"
      subtitle="Log in to track meals, fitness and rewards."
      footer={
        <>
          Don't have an account?{" "}
          <Link to="/register" className="font-semibold text-primary hover:underline">
            Sign up
          </Link>
        </>
      }
    >
      <form onSubmit={handleLogin} className="space-y-4">
        {error && (
          <div className="rounded-xl bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
            {error}
          </div>
        )}

        <Field
          label="Email"
          type="email"
          placeholder="you@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={loading}
          required
        />

        <div>
          <label className="mb-1.5 block text-sm font-medium">Password</label>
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
              {showPassword
                ? <EyeOff className="h-4 w-4" />
                : <Eye    className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              disabled={loading}
              className="accent-[oklch(0.52_0.14_145)]"
            />
            Remember me
          </label>
          <Link to="/forgot-password" className="font-medium text-primary hover:underline">
            Forgot password?
          </Link>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center rounded-full bg-primary py-2.5 text-sm font-semibold text-primary-foreground transition-transform hover:scale-[1.02] disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Signing in…
            </>
          ) : (
            "Sign In"
          )}
        </button>
      </form>
    </AuthCard>
  );
}