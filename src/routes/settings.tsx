import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { USER_UPDATED_EVENT } from "@/components/fitbite/Layout";

// ─────────────────────────────────────────────────────────────────────────────
// Types — mirrors your actual `users` table
// ─────────────────────────────────────────────────────────────────────────────

interface UserProfile {
  id:         string;
  name:       string;
  email:      string;
  goal:       string | null;
  age:        number | null;
  phone:      string | null;
  height_cm:  number | null;
  weight_kg:  number | null;
}

interface NotificationPrefs {
  meal_reminders: boolean;
  weekly_summary: boolean;
  goal_alerts:    boolean;
  tips:           boolean;
}

type UnitSystem = "metric" | "imperial";
type Theme      = "light"  | "dark"    | "system";

// localStorage keys
const LS_USER   = "fitbiteUser";
const LS_LOGIN  = "isLoggedIn";
const LS_NOTIFS = "fitbiteNotifications";
const LS_UNITS  = "fitbiteUnits";
const LS_THEME  = "fitbiteTheme";
const LS_CAL    = "fitbiteCalorieGoal";

// ─────────────────────────────────────────────────────────────────────────────
// Route
// ─────────────────────────────────────────────────────────────────────────────

export const Route = createFileRoute("/settings")({
  component: SettingsPage,
  head: () => ({ meta: [{ title: "Settings — FitBite" }] }),
});

// ─────────────────────────────────────────────────────────────────────────────
// Toast hook
// ─────────────────────────────────────────────────────────────────────────────

type ToastType = "success" | "error" | "info";
interface Toast { id: number; message: string; type: ToastType }
let _toastId = 0;

function useToast() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const show = useCallback((message: string, type: ToastType = "success") => {
    const id = ++_toastId;
    setToasts((p) => [...p, { id, message, type }]);
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), 3500);
  }, []);
  return { toasts, show };
}

// ─────────────────────────────────────────────────────────────────────────────
// Reusable UI components
// ─────────────────────────────────────────────────────────────────────────────

function SectionCard({
  title, description, children,
}: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 shadow-sm">
      <div className="mb-5">
        <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">{title}</h2>
        {description && (
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{description}</p>
        )}
      </div>
      {children}
    </div>
  );
}

function Field({
  label, hint, children,
}: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">{label}</label>
      {children}
      {hint && <p className="text-xs text-zinc-400 dark:text-zinc-500">{hint}</p>}
    </div>
  );
}

function Input({
  value, onChange, type = "text", placeholder, disabled, min, max,
}: {
  value: string | number;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  disabled?: boolean;
  min?: number;
  max?: number;
}) {
  return (
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      disabled={disabled}
      min={min}
      max={max}
      className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800
        px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400
        focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent
        disabled:opacity-50 disabled:cursor-not-allowed transition"
    />
  );
}

function SelectInput<T extends string>({
  value, onChange, options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value as T)}
      className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800
        px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100
        focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition"
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  );
}

function Toggle({
  checked, onChange, label, description,
}: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 border-b border-zinc-100 dark:border-zinc-800 last:border-0">
      <div>
        <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">{label}</p>
        {description && (
          <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-0.5">{description}</p>
        )}
      </div>
      <button
        onClick={() => onChange(!checked)}
        role="switch"
        aria-checked={checked}
        className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent
          transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2
          ${checked ? "bg-emerald-500" : "bg-zinc-300 dark:bg-zinc-600"}`}
      >
        <span
          className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow ring-0
            transition duration-200 ${checked ? "translate-x-5" : "translate-x-0"}`}
        />
      </button>
    </div>
  );
}

function SaveButton({
  onClick, loading, label = "Save changes",
}: { onClick: () => void; loading: boolean; label?: string }) {
  return (
    <button
      onClick={onClick}
      disabled={loading}
      className="mt-5 inline-flex items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-700
        active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed
        px-4 py-2 text-sm font-semibold text-white shadow-sm transition"
    >
      {loading ? (
        <>
          <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
          </svg>
          Saving…
        </>
      ) : label}
    </button>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main page
// ─────────────────────────────────────────────────────────────────────────────

function SettingsPage() {
  const navigate = useNavigate();
  const { toasts, show: showToast } = useToast();

  // ── Session (localStorage — no supabase.auth) ─────────────────────────────
  const [userId,      setUserId]      = useState<string | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(LS_USER) || "{}");
      const uid: string | null = stored?.id ?? null;
      setUserId(uid);
      if (!uid) navigate({ to: "/login" });
    } catch {
      navigate({ to: "/login" });
    } finally {
      setAuthChecked(true);
    }
  }, [navigate]);

  // ── Profile (users table) ──────────────────────────────────────────────────
  const [profile,        setProfile]        = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);

  // ── Preferences (localStorage) ────────────────────────────────────────────
  const [notifs, setNotifs] = useState<NotificationPrefs>(() => {
    try { return JSON.parse(localStorage.getItem(LS_NOTIFS) || "null") ?? {
      meal_reminders: true, weekly_summary: true, goal_alerts: true, tips: false,
    }; } catch { return { meal_reminders: true, weekly_summary: true, goal_alerts: true, tips: false }; }
  });
  const [units,       setUnits]       = useState<UnitSystem>(() => (localStorage.getItem(LS_UNITS)  as UnitSystem) || "metric");
  const [theme,       setTheme]       = useState<Theme>(     () => (localStorage.getItem(LS_THEME)  as Theme)      || "system");
  const [calorieGoal, setCalorieGoal] = useState<number>(    () => parseInt(localStorage.getItem(LS_CAL) || "2000") || 2000);

  // ── Password ──────────────────────────────────────────────────────────────
  const [currentPassword,  setCurrentPassword]  = useState("");
  const [newPassword,      setNewPassword]      = useState("");
  const [confirmPassword,  setConfirmPassword]  = useState("");
  const [passwordLoading,  setPasswordLoading]  = useState(false);

  // ── Delete account ────────────────────────────────────────────────────────
  const [deleteConfirm,   setDeleteConfirm]   = useState("");
  const [deleteLoading,   setDeleteLoading]   = useState(false);
  const [showDeleteZone,  setShowDeleteZone]  = useState(false);

  // ── Active tab ────────────────────────────────────────────────────────────
  const [activeTab, setActiveTab] = useState<"profile" | "preferences" | "security" | "account">("profile");

  // ── Load profile from users table ─────────────────────────────────────────
  useEffect(() => {
    if (!userId) return;
    supabase
      .from("users")
      .select("id, name, email, goal, age, phone, height_cm, weight_kg")
      .eq("id", userId)
      .single()
      .then(({ data, error }) => {
        if (error) { showToast("Failed to load profile.", "error"); return; }
        if (data) {
          setProfile({
            id:        data.id,
            name:      data.name        ?? "",
            email:     data.email       ?? "",
            goal:      data.goal        ?? "",
            age:       data.age         ?? null,
            phone:     data.phone       ?? "",
            height_cm: data.height_cm   ?? null,
            weight_kg: data.weight_kg   ?? null,
          });
        }
      });
  }, [userId, showToast]);

  // ─────────────────────────────────────────────────────────────────────────
  // Handlers
  // ─────────────────────────────────────────────────────────────────────────

  // Save profile → users table + full localStorage sync + notify other pages
  const handleSaveProfile = async () => {
    if (!profile) return;
    setProfileLoading(true);
    const { error } = await supabase
      .from("users")
      .update({
        name:      profile.name,
        goal:      profile.goal,
        age:       profile.age,
        phone:     profile.phone,
        height_cm: profile.height_cm,
        weight_kg: profile.weight_kg,
      })
      .eq("id", profile.id);
    setProfileLoading(false);
    if (error) {
      showToast("Couldn't save profile. Try again.", "error");
      return;
    }

    // Keep localStorage copy FULLY in sync — not just the name — so every
    // page reading "fitbiteUser" (Profile, Dashboard, header, etc.) shows
    // the latest goal/age/phone/height/weight without a refresh.
    const stored = JSON.parse(localStorage.getItem(LS_USER) || "{}");
    const updatedUser = {
      ...stored,
      id:        profile.id,
      name:      profile.name,
      email:     profile.email,
      goal:      profile.goal,
      age:       profile.age,
      phone:     profile.phone,
      heightCm:  profile.height_cm,
      weightKg:  profile.weight_kg,
    };
    localStorage.setItem(LS_USER, JSON.stringify(updatedUser));

    // Notify every page listening for profile changes (Profile page, Layout
    // header, etc.) so they re-read localStorage / re-fetch immediately.
    window.dispatchEvent(new Event(USER_UPDATED_EVENT));

    showToast("Profile saved.", "success");
  };

  // Save preferences → localStorage only
  const handleSavePreferences = () => {
    localStorage.setItem(LS_NOTIFS, JSON.stringify(notifs));
    localStorage.setItem(LS_UNITS,  units);
    localStorage.setItem(LS_THEME,  theme);
    localStorage.setItem(LS_CAL,    String(calorieGoal));

    // Apply theme immediately
    const root = document.documentElement;
    if (theme === "dark")  { root.classList.add("dark");  root.classList.remove("light"); }
    if (theme === "light") { root.classList.remove("dark"); }
    if (theme === "system") {
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      root.classList.toggle("dark", prefersDark);
    }
    showToast("Preferences saved.", "success");
  };

  // Change password → update users table directly (no supabase.auth)
  const handleChangePassword = async () => {
    if (!newPassword || !confirmPassword) {
      showToast("Fill in all password fields.", "error"); return;
    }
    if (newPassword !== confirmPassword) {
      showToast("New passwords don't match.", "error"); return;
    }
    if (newPassword.length < 8) {
      showToast("Password must be at least 8 characters.", "error"); return;
    }
    if (!userId) return;

    setPasswordLoading(true);

    // Verify current password first
    const { data: user, error: fetchErr } = await supabase
      .from("users")
      .select("password")
      .eq("id", userId)
      .single();

    if (fetchErr || !user) {
      setPasswordLoading(false);
      showToast("Couldn't verify current password.", "error"); return;
    }

    if (user.password !== currentPassword) {
      setPasswordLoading(false);
      showToast("Current password is incorrect.", "error"); return;
    }

    const { error } = await supabase
      .from("users")
      .update({ password: newPassword })
      .eq("id", userId);

    setPasswordLoading(false);
    if (error) {
      showToast("Password update failed.", "error");
    } else {
      showToast("Password updated.", "success");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    }
  };

  // Logout — clear localStorage, no supabase.auth
  const handleLogout = () => {
    localStorage.removeItem(LS_USER);
    localStorage.removeItem(LS_LOGIN);
    navigate({ to: "/login" });
  };

  // Export data — fetch from all three tables and download as JSON
  const handleExport = async () => {
    if (!userId) return;
    showToast("Preparing export…", "info");

    const [{ data: userData }, { data: logs }, { data: rewards }] = await Promise.all([
      supabase.from("users").select("id, name, email, goal, age, phone, height_cm, weight_kg").eq("id", userId).single(),
      supabase.from("fitness_logs").select("*").eq("user_id", userId),
      supabase.from("rewards").select("*").eq("user_id", userId),
    ]);

    const blob = new Blob(
      [JSON.stringify({ profile: userData, fitness_logs: logs, rewards }, null, 2)],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const a   = document.createElement("a");
    a.href    = url;
    a.download = `fitbite-data-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Export downloaded.", "success");
  };

  // Delete account — wipe fitness_logs, rewards, then users row
  const handleDeleteAccount = async () => {
    if (deleteConfirm !== "DELETE") {
      showToast("Type DELETE (all caps) to confirm.", "error"); return;
    }
    if (!userId) return;
    setDeleteLoading(true);

    const [{ error: logsErr }, { error: rewardsErr }] = await Promise.all([
      supabase.from("fitness_logs").delete().eq("user_id", userId),
      supabase.from("rewards").delete().eq("user_id", userId),
    ]);

    if (logsErr || rewardsErr) {
      setDeleteLoading(false);
      showToast("Deletion failed — try again.", "error"); return;
    }

    const { error: userErr } = await supabase.from("users").delete().eq("id", userId);
    if (userErr) {
      setDeleteLoading(false);
      showToast("Account deletion failed. Contact support.", "error"); return;
    }

    // Clear all FitBite localStorage keys
    [LS_USER, LS_LOGIN, LS_NOTIFS, LS_UNITS, LS_THEME, LS_CAL].forEach((k) =>
      localStorage.removeItem(k),
    );
    navigate({ to: "/login" });
  };

  // ── Loading spinner ───────────────────────────────────────────────────────
  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950">
        <svg className="animate-spin h-8 w-8 text-emerald-500" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
        </svg>
      </div>
    );
  }

  // ── Password strength util ─────────────────────────────────────────────────
  const passwordStrength =
    newPassword.length >= 12 &&
    /[A-Z]/.test(newPassword) &&
    /[0-9]/.test(newPassword) &&
    /[^A-Za-z0-9]/.test(newPassword) ? 4 :
    newPassword.length >= 10 ? 3 :
    newPassword.length >= 8  ? 2 :
    newPassword.length >  0  ? 1 : 0;

  const strengthLabel = ["", "Too short", "Weak", "Good", "Strong"][passwordStrength] ?? "";
  const strengthColor = ["", "bg-red-500", "bg-orange-400", "bg-yellow-400", "bg-emerald-500"][passwordStrength] ?? "";

  const tabs = [
    { id: "profile"     as const, label: "Profile",     icon: "👤" },
    { id: "preferences" as const, label: "Preferences", icon: "🎛️" },
    { id: "security"    as const, label: "Security",    icon: "🔒" },
    { id: "account"     as const, label: "Account",     icon: "⚙️" },
  ];

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">

      {/* ── Header ── */}
      <div className="border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-5 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100 tracking-tight">
              Settings
            </h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
              {profile?.name ? `Signed in as ${profile.name}` : "Manage your FitBite account"}
            </p>
          </div>
          <button
            onClick={handleLogout}
            className="text-sm font-medium text-zinc-500 hover:text-red-600 dark:text-zinc-400 dark:hover:text-red-400 transition"
          >
            Log out
          </button>
        </div>

        {/* Tabs */}
        <div className="max-w-3xl mx-auto px-4 sm:px-6 flex gap-1 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-3 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition
                ${activeTab === tab.id
                  ? "border-emerald-500 text-emerald-600 dark:text-emerald-400"
                  : "border-transparent text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
                }`}
            >
              <span className="text-base leading-none">{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Content ── */}
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">

        {/* ══ Profile tab ══ */}
        {activeTab === "profile" && (
          <>
            {!profile ? (
              <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 animate-pulse space-y-4">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="h-9 w-full rounded-lg bg-zinc-100 dark:bg-zinc-800" />
                ))}
              </div>
            ) : (
              <>
                <SectionCard title="Personal info" description="Your name, contact, and fitness profile.">
                  <div className="space-y-4">
                    <Field label="Name">
                      <Input
                        value={profile.name}
                        onChange={(v) => setProfile({ ...profile, name: v })}
                        placeholder="Your name"
                      />
                    </Field>

                    <Field label="Email" hint="Contact support to change your email address.">
                      <Input value={profile.email} onChange={() => {}} disabled type="email" />
                    </Field>

                    <div className="grid grid-cols-2 gap-4">
                      <Field label="Age">
                        <Input
                          type="number"
                          value={profile.age ?? ""}
                          onChange={(v) => setProfile({ ...profile, age: parseInt(v) || null })}
                          placeholder="e.g. 28"
                          min={10}
                          max={120}
                        />
                      </Field>
                      <Field label="Phone">
                        <Input
                          type="tel"
                          value={profile.phone ?? ""}
                          onChange={(v) => setProfile({ ...profile, phone: v })}
                          placeholder="+91 9876543210"
                        />
                      </Field>
                    </div>
                  </div>
                  <SaveButton onClick={handleSaveProfile} loading={profileLoading} />
                </SectionCard>

                <SectionCard title="Body metrics" description="Used to personalise your fitness recommendations.">
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <Field label="Height (cm)">
                        <Input
                          type="number"
                          value={profile.height_cm ?? ""}
                          onChange={(v) => setProfile({ ...profile, height_cm: parseFloat(v) || null })}
                          placeholder="175"
                          min={50}
                          max={300}
                        />
                      </Field>
                      <Field label="Weight (kg)">
                        <Input
                          type="number"
                          value={profile.weight_kg ?? ""}
                          onChange={(v) => setProfile({ ...profile, weight_kg: parseFloat(v) || null })}
                          placeholder="70"
                          min={10}
                          max={500}
                        />
                      </Field>
                    </div>

                    {/* BMI indicator */}
                    {profile.height_cm && profile.weight_kg && (
                      <div className="rounded-lg bg-zinc-50 dark:bg-zinc-800 px-4 py-3 text-sm">
                        {(() => {
                          const bmi = profile.weight_kg / Math.pow(profile.height_cm / 100, 2);
                          const label =
                            bmi < 18.5 ? "Underweight" :
                            bmi < 25   ? "Normal weight" :
                            bmi < 30   ? "Overweight"    : "Obese";
                          const color =
                            bmi < 18.5 ? "text-blue-500" :
                            bmi < 25   ? "text-emerald-500" :
                            bmi < 30   ? "text-yellow-500"  : "text-red-500";
                          return (
                            <span>BMI: <strong className={color}>{bmi.toFixed(1)}</strong> — {label}</span>
                          );
                        })()}
                      </div>
                    )}

                    <Field label="Fitness goal">
                      <Input
                        value={profile.goal ?? ""}
                        onChange={(v) => setProfile({ ...profile, goal: v })}
                        placeholder="e.g. Lose weight, Build muscle, Stay active…"
                      />
                    </Field>
                  </div>
                  <SaveButton onClick={handleSaveProfile} loading={profileLoading} />
                </SectionCard>
              </>
            )}
          </>
        )}

        {/* ══ Preferences tab ══ */}
        {activeTab === "preferences" && (
          <>
            <SectionCard title="App preferences" description="Stored locally on this device.">
              <div className="space-y-4">
                <Field label="Unit system">
                  <SelectInput<UnitSystem>
                    value={units}
                    onChange={setUnits}
                    options={[
                      { value: "metric",   label: "Metric (kg, cm, ml)" },
                      { value: "imperial", label: "Imperial (lb, in, fl oz)" },
                    ]}
                  />
                </Field>

                <Field label="Theme">
                  <SelectInput<Theme>
                    value={theme}
                    onChange={setTheme}
                    options={[
                      { value: "system", label: "System default" },
                      { value: "light",  label: "Light"          },
                      { value: "dark",   label: "Dark"           },
                    ]}
                  />
                </Field>

                <Field label="Daily calorie goal" hint="Used to track your intake progress.">
                  <Input
                    type="number"
                    value={calorieGoal}
                    onChange={(v) => setCalorieGoal(parseInt(v) || 2000)}
                    placeholder="2000"
                    min={500}
                    max={10000}
                  />
                </Field>
              </div>
              <SaveButton onClick={handleSavePreferences} loading={false} label="Save preferences" />
            </SectionCard>

            <SectionCard title="Notifications" description="Controls what FitBite reminds you about.">
              <div>
                <Toggle
                  checked={notifs.meal_reminders}
                  onChange={(v) => setNotifs({ ...notifs, meal_reminders: v })}
                  label="Meal reminders"
                  description="Daily nudges to log breakfast, lunch, and dinner."
                />
                <Toggle
                  checked={notifs.weekly_summary}
                  onChange={(v) => setNotifs({ ...notifs, weekly_summary: v })}
                  label="Weekly summary"
                  description="A Sunday digest of your nutrition and fitness trends."
                />
                <Toggle
                  checked={notifs.goal_alerts}
                  onChange={(v) => setNotifs({ ...notifs, goal_alerts: v })}
                  label="Goal alerts"
                  description="Notified when you hit or exceed your daily goals."
                />
                <Toggle
                  checked={notifs.tips}
                  onChange={(v) => setNotifs({ ...notifs, tips: v })}
                  label="Nutrition tips"
                  description="Occasional evidence-based tips from FitBite."
                />
              </div>
              <SaveButton onClick={handleSavePreferences} loading={false} label="Save preferences" />
            </SectionCard>
          </>
        )}

        {/* ══ Security tab ══ */}
        {activeTab === "security" && (
          <SectionCard
            title="Change password"
            description="Update the password stored with your account."
          >
            <div className="space-y-4">
              <Field label="Current password">
                <Input
                  type="password"
                  value={currentPassword}
                  onChange={setCurrentPassword}
                  placeholder="••••••••"
                />
              </Field>

              <Field label="New password" hint="At least 8 characters.">
                <Input
                  type="password"
                  value={newPassword}
                  onChange={setNewPassword}
                  placeholder="••••••••"
                />
              </Field>

              {/* Password strength */}
              {newPassword.length > 0 && (
                <div>
                  <div className="flex gap-1 mb-1">
                    {[1, 2, 3, 4].map((i) => (
                      <div
                        key={i}
                        className={`h-1 flex-1 rounded-full transition-colors
                          ${i <= passwordStrength ? strengthColor : "bg-zinc-200 dark:bg-zinc-700"}`}
                      />
                    ))}
                  </div>
                  <p className="text-xs text-zinc-400 dark:text-zinc-500">{strengthLabel}</p>
                </div>
              )}

              <Field label="Confirm new password">
                <Input
                  type="password"
                  value={confirmPassword}
                  onChange={setConfirmPassword}
                  placeholder="••••••••"
                />
              </Field>

              {/* Match indicator */}
              {confirmPassword.length > 0 && (
                <p className={`text-xs ${newPassword === confirmPassword ? "text-emerald-500" : "text-red-500"}`}>
                  {newPassword === confirmPassword ? "✓ Passwords match" : "✕ Passwords don't match"}
                </p>
              )}
            </div>

            <SaveButton onClick={handleChangePassword} loading={passwordLoading} label="Update password" />
          </SectionCard>
        )}

        {/* ══ Account tab ══ */}
        {activeTab === "account" && (
          <>
            <SectionCard title="Export your data" description="Download all your FitBite data as a JSON file.">
              <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-4">
                Includes your profile, all fitness logs, and reward history.
              </p>
              <button
                onClick={handleExport}
                className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 dark:border-zinc-700
                  bg-white dark:bg-zinc-800 px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300
                  hover:bg-zinc-50 dark:hover:bg-zinc-700 transition active:scale-95"
              >
                <span>📦</span> Download my data
              </button>
            </SectionCard>

            <SectionCard title="Sign out" description="Clears your session on this device.">
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 dark:border-zinc-700
                  bg-white dark:bg-zinc-800 px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300
                  hover:bg-zinc-50 dark:hover:bg-zinc-700 transition active:scale-95"
              >
                <span>🚪</span> Log out
              </button>
            </SectionCard>

            {/* Danger zone */}
            <div className="border border-red-200 dark:border-red-900 rounded-2xl p-6 bg-red-50 dark:bg-red-950/30">
              <h2 className="text-base font-semibold text-red-700 dark:text-red-400">
                Delete account
              </h2>
              <p className="mt-1 text-sm text-red-600/80 dark:text-red-400/70">
                Permanently deletes your profile, all fitness logs, and reward history. There is no undo.
              </p>

              {!showDeleteZone ? (
                <button
                  onClick={() => setShowDeleteZone(true)}
                  className="mt-4 inline-flex items-center gap-2 rounded-lg border border-red-300 dark:border-red-800
                    bg-white dark:bg-zinc-900 px-4 py-2 text-sm font-medium text-red-600 dark:text-red-400
                    hover:bg-red-50 dark:hover:bg-red-950/50 transition active:scale-95"
                >
                  <span>⚠️</span> I want to delete my account
                </button>
              ) : (
                <div className="mt-4 space-y-3">
                  <p className="text-sm font-medium text-red-700 dark:text-red-400">
                    Type <span className="font-mono font-bold">DELETE</span> to confirm:
                  </p>
                  <input
                    type="text"
                    value={deleteConfirm}
                    onChange={(e) => setDeleteConfirm(e.target.value)}
                    placeholder="DELETE"
                    className="w-full max-w-xs rounded-lg border border-red-300 dark:border-red-800 bg-white dark:bg-zinc-900
                      px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400
                      focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={handleDeleteAccount}
                      disabled={deleteLoading || deleteConfirm !== "DELETE"}
                      className="inline-flex items-center gap-2 rounded-lg bg-red-600 hover:bg-red-700
                        disabled:opacity-50 disabled:cursor-not-allowed
                        px-4 py-2 text-sm font-semibold text-white transition active:scale-95"
                    >
                      {deleteLoading ? "Deleting…" : "Delete my account"}
                    </button>
                    <button
                      onClick={() => { setShowDeleteZone(false); setDeleteConfirm(""); }}
                      className="px-4 py-2 text-sm text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 transition"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* ── Toast stack ── */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-4 py-3 rounded-xl shadow-lg text-sm font-medium text-white pointer-events-auto
              flex items-center gap-2
              ${t.type === "success" ? "bg-emerald-600" : t.type === "error" ? "bg-red-600" : "bg-zinc-700"}`}
          >
            {t.type === "success" ? "✓" : t.type === "error" ? "✕" : "ℹ"}
            {t.message}
          </div>
        ))}
      </div>
    </div>
  );
}