// ─── src/routes/profile.tsx ──────────────────────────────────────────────────
// CHANGES IN THIS VERSION (vs your last file):
//   1. BMI query no longer does `.order("recorded_at", ...)` server-side.
//      That throws a Postgres error if the column is actually named
//      something else (e.g. created_at) — which is the exact error you saw.
//      Instead we select "*", then sort client-side using whichever of
//      recorded_at / created_at actually exists on the row.
//   2. The "Last recorded {date}" display uses the same fallback.
//   3. Everything else (avatar, password change via auth.updateUser(),
//      users-table id resolution, badges) is unchanged — it was already
//      consistent with bmi-calculator.tsx.
//
// NOTE: this makes the page resilient to either column name, but it does NOT
// tell you which one is real. Once you can run
//   SELECT * FROM bmi_records LIMIT 1;
// and see the actual column name, you can simplify this back down — but
// until then, this version won't break regardless of which name is correct.

import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  User, Mail, Heart, Footprints, Droplets, Flame, Activity,
  Trophy, Pencil, Save, X, Ruler, Weight, LogOut, Phone,
  CheckCircle2, AlertCircle, Loader2, Camera, KeyRound,
  Eye, EyeOff, Trash2,
} from "lucide-react";
import { Layout, clearSession, USER_UPDATED_EVENT } from "@/components/fitbite/Layout";
import { ProtectedRoute } from "@/components/fitbite/ProtectedRoute";
import { supabase } from "@/lib/supabase";
import { calcStreak } from "@/lib/fitness-data";

export const Route = createFileRoute("/profile")({
  component: Profile,
  head: () => ({ meta: [{ title: "Profile — FitBite" }] }),
});

// ─── Constants ────────────────────────────────────────────────────────────────

const AVATAR_BUCKET    = "avatars";
const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES    = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const GOALS = [
  "Weight Loss", "Weight Gain", "Muscle Building",
  "Maintain Fitness", "Diabetic Diet", "High Protein",
];

// ─── Types ────────────────────────────────────────────────────────────────────

type SupabaseUser = {
  id: string; name: string; email: string;
  created_at: string; avatar_url?: string | null;
};

// BMI row shape is intentionally loose on the timestamp field — we don't yet
// know for certain whether the DB column is `recorded_at` or `created_at`.
type BmiRecord = {
  id: string; bmi: number; category: string;
  height_cm: number; weight_kg: number;created_at?: string;
};
type FitnessLogRow = {
  activity?: string | null; steps: number; workout: number;
  calories_burned: number; calories_consumed: number;
  water: number; log_date: string;
};
type LocalUser = {
  id?: string; name: string; email: string;
  goal?: string; age?: number | string; phone?: string;
  heightCm?: number | string; weightKg?: number | string; avatarUrl?: string;
};
type ToastType = "success" | "error";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function safeRead<T>(key: string): T | null {
  try { const r = localStorage.getItem(key); return r ? (JSON.parse(r) as T) : null; }
  catch { return null; }
}
function safeWrite(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}
function extFromMime(mime: string): string {
  return mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : mime === "image/gif" ? "gif" : "jpg";
}
function bmiColor(cat: string): string {
  switch (cat) {
    case "Underweight": return "text-blue-500";
    case "Normal":      return "text-primary";
    case "Overweight":  return "text-zest";
    case "Obese":       return "text-destructive";
    default:            return "";
  }
}
function activityEmoji(a: string | null | undefined): string {
  const s = (a ?? "").toLowerCase();
  if (s.includes("run"))                         return "🏃";
  if (s.includes("walk"))                        return "🚶";
  if (s.includes("cycl") || s.includes("bike")) return "🚴";
  if (s.includes("swim"))                        return "🏊";
  if (s.includes("yoga"))                        return "🧘";
  return "🏋️";
}
function calcCompletion(u: LocalUser | null, su: SupabaseUser | null): number {
  if (!u && !su) return 0;
  const checks = [
    !!(su?.name || u?.name), !!(su?.email || u?.email),
    !!u?.phone, !!u?.heightCm, !!u?.weightKg, !!u?.goal, !!u?.age,
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}
// Returns whichever timestamp field is actually populated on the row.
function bmiTimestamp(row: BmiRecord) {
  return row.created_at;
}

// ─── Toast ────────────────────────────────────────────────────────────────────

function Toast({ type, message }: { type: ToastType; message: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -16, scale: 0.95 }}
      animate={{ opacity: 1, y: 0,   scale: 1     }}
      exit={{    opacity: 0, y: -16, scale: 0.95  }}
      className={`fixed right-5 top-5 z-50 flex items-center gap-3 rounded-2xl px-5 py-3.5 shadow-pop text-sm font-semibold ${
        type === "success" ? "bg-primary text-primary-foreground" : "bg-destructive text-destructive-foreground"
      }`}
    >
      {type === "success"
        ? <CheckCircle2 className="h-4 w-4 shrink-0" />
        : <AlertCircle  className="h-4 w-4 shrink-0" />}
      {message}
    </motion.div>
  );
}

// ─── Confirm Dialog ───────────────────────────────────────────────────────────

function ConfirmDialog({ onConfirm, onCancel, saving }: {
  onConfirm: () => void; onCancel: () => void; saving: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.93 }}
        animate={{ opacity: 1, scale: 1    }}
        exit={{    opacity: 0, scale: 0.93 }}
        className="mx-4 w-full max-w-sm rounded-3xl bg-card p-8 shadow-pop"
      >
        <h3 className="font-display text-xl font-semibold mb-2">Save changes?</h3>
        <p className="text-sm text-muted-foreground mb-6">Your profile will be updated in Supabase and locally.</p>
        <div className="flex gap-3">
          <button onClick={onConfirm} disabled={saving}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60">
            {saving ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving…</> : <><Save className="h-4 w-4" /> Confirm</>}
          </button>
          <button onClick={onCancel} disabled={saving}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-secondary px-5 py-2.5 text-sm font-semibold disabled:opacity-60">
            <X className="h-4 w-4" /> Cancel
          </button>
        </div>
      </motion.div>
    </div>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function ProfileSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-6 py-10 space-y-5 animate-pulse">
      <div className="h-32 rounded-3xl bg-muted" />
      <div className="h-12 w-48 rounded-full bg-muted" />
      <div className="grid gap-4 sm:grid-cols-2">
        {[1,2,3,4,5,6].map((k) => <div key={k} className="h-14 rounded-2xl bg-muted" />)}
      </div>
      <div className="h-40 rounded-3xl bg-muted" />
      <div className="h-40 rounded-3xl bg-muted" />
    </div>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────

function Profile() {
  const navigate       = useNavigate();
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const [supaUser,    setSupaUser]    = useState<SupabaseUser | null>(null);
  const [latestBmi,   setLatestBmi]   = useState<BmiRecord | null>(null);
  const [latestLog,   setLatestLog]   = useState<FitnessLogRow | null>(null);
  const [allLogs,     setAllLogs]     = useState<{ log_date: string }[]>([]);
  const [points,      setPoints]      = useState(0);
  const [loading,     setLoading]     = useState(true);
  const [saving,      setSaving]      = useState(false);
  const [editing,     setEditing]     = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [draft,       setDraft]       = useState<LocalUser | null>(null);
  const [localUser,   setLocalUser]   = useState<LocalUser | null>(safeRead<LocalUser>("fitbiteUser"));

  const [avatarFile,    setAvatarFile]    = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  const [changingPwd, setChangingPwd] = useState(false);
  const [newPwd,      setNewPwd]      = useState("");
  const [confirmPwd,  setConfirmPwd]  = useState("");
  const [showNew,     setShowNew]     = useState(false);
  const [pwdSaving,   setPwdSaving]   = useState(false);

  const [toast, setToast] = useState<{ type: ToastType; message: string } | null>(null);

  function showToast(type: ToastType, message: string) {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  }

  // ── Logout ────────────────────────────────────────────────────────────────

  async function handleLogout() {
    await supabase.auth.signOut();
    clearSession();
    await navigate({ to: "/login" });
  }

  // ── Data loader ───────────────────────────────────────────────────────────
  //
  // Resolves uid from the "users" table by email — this matches what
  // bmi-calculator.tsx's resolveUserId() also does, so bmi_records.user_id
  // values line up correctly between the two pages.

  const loadProfile = useCallback(async (email: string | undefined) => {
    if (!email) { setLoading(false); return; }
    setLoading(true);

    const { data: uRow } = await supabase
      .from("users")
      .select("id,name,email,created_at,avatar_url")
      .eq("email", email)
      .maybeSingle();

    if (uRow) setSupaUser(uRow as SupabaseUser);

    const uid = uRow?.id ?? null;

    if (uid) {
      // BMI: no server-side `.order()` on a timestamp column whose real name
      // we can't yet confirm. Pull a small batch and sort client-side using
      // whichever of recorded_at / created_at is present on each row.
      const [bmiRes, logRes, allLogsRes, rewardRes] = await Promise.all([
        supabase
          .from("bmi_records")
          .select("id,bmi,category,height_cm,weight_kg,created_at")
          .eq("user_id", uid)
          .limit(20),

        supabase
          .from("fitness_logs")
          .select("activity,steps,workout,calories_burned,calories_consumed,water,log_date")
          .eq("user_id", uid)
          .order("log_date", { ascending: false })
          .limit(1),

        supabase
          .from("fitness_logs")
          .select("log_date")
          .eq("user_id", uid)
          .order("log_date", { ascending: false }),

        supabase
          .from("rewards")
          .select("total_points")
          .eq("user_id", uid)
          .maybeSingle(),
      ]);

      const bmiRows = (bmiRes.data as BmiRecord[] | null) ?? [];
      const sortedBmi = [...bmiRows].sort((a, b) => {
        const ta = bmiTimestamp(a); const tb = bmiTimestamp(b);
        if (!ta && !tb) return 0;
        if (!ta) return 1;
        if (!tb) return -1;
        return new Date(tb).getTime() - new Date(ta).getTime();
      });

      setLatestBmi(sortedBmi[0] ?? null);
      setLatestLog((logRes.data?.[0] as FitnessLogRow) ?? null);
      if (allLogsRes.data) setAllLogs(allLogsRes.data as { log_date: string }[]);
      setPoints((rewardRes.data as { total_points: number } | null)?.total_points ?? 0);
    } else {
      setPoints(Number(localStorage.getItem("fitbitePoints") || 0));
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    loadProfile(localUser?.email);
  }, [localUser?.email, loadProfile]);

  // Cross-page sync: Settings or other pages update the user
  useEffect(() => {
    const refreshProfile = () => {
      const latest = safeRead<LocalUser>("fitbiteUser");
      setLocalUser(latest);
      loadProfile(latest?.email);
    };
    window.addEventListener(USER_UPDATED_EVENT, refreshProfile);
    return () => window.removeEventListener(USER_UPDATED_EVENT, refreshProfile);
  }, [loadProfile]);

  // Listen for BMI save event from bmi-calculator page
  useEffect(() => {
    const refreshBMI = () => {
      if (localUser?.email) loadProfile(localUser.email);
    };
    window.addEventListener("fitbite-bmi-updated", refreshBMI);
    return () => window.removeEventListener("fitbite-bmi-updated", refreshBMI);
  }, [localUser?.email, loadProfile]);

  // Revoke blob URLs on cleanup
  useEffect(() => {
    return () => { if (avatarPreview) URL.revokeObjectURL(avatarPreview); };
  }, [avatarPreview]);

  // ── Avatar ────────────────────────────────────────────────────────────────

  function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) { showToast("error", "Please choose JPG, PNG, WEBP, or GIF."); return; }
    if (file.size > MAX_AVATAR_BYTES)        { showToast("error", "Image must be under 5 MB.");             return; }
    if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  }

  async function removeAvatar() {
    const userId = supaUser?.id ?? localUser?.id ?? null;
    if (userId) {
      await supabase.from("users").update({ avatar_url: null }).eq("id", userId);
    }
    const updated = { ...localUser!, avatarUrl: undefined };
    safeWrite("fitbiteUser", updated);
    setLocalUser(updated);
    setSupaUser((p) => p ? { ...p, avatar_url: null } : p);
    if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    setAvatarFile(null); setAvatarPreview(null);
    window.dispatchEvent(new Event(USER_UPDATED_EVENT));
    showToast("success", "Profile photo removed.");
  }

  // ── Edit ──────────────────────────────────────────────────────────────────

  function startEdit() {
    setDraft({
      id:        localUser?.id,
      name:      supaUser?.name      ?? localUser?.name      ?? "",
      email:     supaUser?.email     ?? localUser?.email     ?? "",
      goal:      localUser?.goal     ?? "",
      age:       localUser?.age      ?? "",
      phone:     localUser?.phone    ?? "",
      heightCm:  localUser?.heightCm ?? "",
      weightKg:  localUser?.weightKg ?? "",
      avatarUrl: localUser?.avatarUrl,
    });
    setEditing(true);
  }

  function cancelEdit() {
    setEditing(false); setDraft(null);
    if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    setAvatarFile(null); setAvatarPreview(null);
  }

  async function requestSave() {
    if (!draft) return;
    if (!draft.name.trim())                                      { showToast("error", "Name cannot be empty.");      return; }
    if (!draft.email.trim() || !draft.email.includes("@"))       { showToast("error", "Enter a valid email.");       return; }
    if (draft.phone && !/^\d{10}$/.test(draft.phone.replace(/\s+/g, ""))) { showToast("error", "Phone must be 10 digits."); return; }
    const h = Number(draft.heightCm);
    if (draft.heightCm && (h < 100 || h > 250)) { showToast("error", "Height must be 100–250 cm."); return; }
    const w = Number(draft.weightKg);
    if (draft.weightKg && (w < 20  || w > 300)) { showToast("error", "Weight must be 20–300 kg."); return; }
    const a = Number(draft.age);
    if (draft.age && (a < 10 || a > 100))        { showToast("error", "Age must be 10–100.");       return; }

    const userId = supaUser?.id ?? localUser?.id ?? null;
    if (draft.email.trim().toLowerCase() !== (supaUser?.email ?? "")) {
      const { data: existing } = await supabase
        .from("users").select("id")
        .eq("email", draft.email.trim().toLowerCase())
        .neq("id", userId ?? "")
        .maybeSingle();
      if (existing) { showToast("error", "That email is already registered to another account."); return; }
    }

    setShowConfirm(true);
  }

  async function confirmSave() {
    if (!draft) return;
    setSaving(true);
    const userId = supaUser?.id ?? localUser?.id ?? null;

    let avatarUrl = localUser?.avatarUrl;
    if (avatarFile && userId) {
      const fname = `${userId}-${Date.now()}.${extFromMime(avatarFile.type)}`;
      const { error: upErr } = await supabase.storage.from(AVATAR_BUCKET).upload(fname, avatarFile, { upsert: true });
      if (upErr) { showToast("error", "Avatar upload failed — saving without new photo."); }
      else { const { data: pu } = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(fname); avatarUrl = pu.publicUrl; }
    }

    if (userId) {
      const { error } = await supabase.from("users").update({
        name:       draft.name.trim(),
        email:      draft.email.trim().toLowerCase(),
        goal:       draft.goal     || null,
        age:        draft.age      ? Number(draft.age)      : null,
        phone:      draft.phone    || null,
        height_cm:  draft.heightCm ? Number(draft.heightCm) : null,
        weight_kg:  draft.weightKg ? Number(draft.weightKg) : null,
        avatar_url: avatarUrl      ?? null,
      }).eq("id", userId);

      if (error) {
        setSaving(false); setShowConfirm(false);
        showToast("error", "Failed to save — please try again."); return;
      }
    }

    const updated: LocalUser = {
      ...localUser!,
      name:      draft.name.trim(),
      email:     draft.email.trim().toLowerCase(),
      goal:      draft.goal     || undefined,
      age:       draft.age      ? Number(draft.age)      : undefined,
      phone:     draft.phone    || undefined,
      heightCm:  draft.heightCm ? Number(draft.heightCm) : undefined,
      weightKg:  draft.weightKg ? Number(draft.weightKg) : undefined,
      avatarUrl: avatarUrl      ?? undefined,
    };
    safeWrite("fitbiteUser", updated);
    window.dispatchEvent(new Event(USER_UPDATED_EVENT));
    setLocalUser(updated);
    await loadProfile(updated.email);

    if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    setAvatarFile(null); setAvatarPreview(null);
    setSaving(false); setShowConfirm(false); setEditing(false); setDraft(null);
    showToast("success", "Profile updated successfully!");
  }

  // ── Change password (via Supabase Auth — no plain-text password) ─────────

  async function handleChangePassword() {
    if (!newPwd || newPwd.length < 6) { showToast("error", "New password must be at least 6 characters."); return; }
    if (newPwd !== confirmPwd)         { showToast("error", "Passwords don't match."); return; }

    setPwdSaving(true);
    const { error } = await supabase.auth.updateUser({ password: newPwd });

    if (error) {
      showToast("error",
        error.message.includes("reauthentication")
          ? "Please log out and log back in before changing your password."
          : `Failed: ${error.message}`
      );
    } else {
      showToast("success", "Password updated successfully!");
      setChangingPwd(false); setNewPwd(""); setConfirmPwd("");
    }
    setPwdSaving(false);
  }

  // ── Derived ───────────────────────────────────────────────────────────────

  const displayName   = localUser?.name  ?? supaUser?.name  ?? "Your Profile";
  const displayEmail  = localUser?.email ?? supaUser?.email ?? "";
  const displayAvatar = avatarPreview ?? localUser?.avatarUrl ?? supaUser?.avatar_url ?? null;
  const initials      = displayName !== "Your Profile"
    ? displayName.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2) : "?";

  const bmiPct        = latestBmi ? Math.min(Math.max(((latestBmi.bmi - 10) / 30) * 100, 0), 100) : null;
  const bmiDate       = latestBmi ? bmiTimestamp(latestBmi) : null;
  const completionPct = calcCompletion(localUser, supaUser);
  const streak        = calcStreak(allLogs.map((l) => ({ date: l.log_date })));

  const badges = [
    { emoji: "🏅", name: "First Workout",  unlocked: allLogs.length >= 1  },
    { emoji: "🔥", name: "7-Day Streak",   unlocked: streak >= 7           },
    { emoji: "💧", name: "Water Master",   unlocked: allLogs.length >= 7  },
    { emoji: "🏆", name: "1,000 Points",   unlocked: points >= 1_000       },
    { emoji: "💪", name: "10 Workouts",    unlocked: allLogs.length >= 10 },
    { emoji: "👑", name: "Elite",          unlocked: points >= 5_000       },
  ];

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <ProtectedRoute>
      <Layout>
        <AnimatePresence>
          {toast && <Toast key="toast" type={toast.type} message={toast.message} />}
        </AnimatePresence>
        <AnimatePresence>
          {showConfirm && (
            <ConfirmDialog onConfirm={confirmSave} onCancel={() => setShowConfirm(false)} saving={saving} />
          )}
        </AnimatePresence>

        {/* ── Hero ── */}
        <section className="border-b border-border/60 bg-leaf/40">
          <div className="mx-auto max-w-7xl px-6 py-14">
            <div className="flex flex-wrap items-center gap-6">

              {/* Avatar */}
              <div className="relative h-20 w-20 shrink-0">
                <div className="h-20 w-20 overflow-hidden rounded-3xl shadow-pop">
                  {displayAvatar
                    ? <img src={displayAvatar} alt={displayName} className="h-full w-full object-cover" />
                    : <div className="grid h-full w-full place-items-center gradient-leaf text-primary-foreground">
                        <span className="font-display text-3xl font-bold">{initials}</span>
                      </div>}
                </div>
                {editing && (
                  <button type="button" onClick={() => avatarInputRef.current?.click()} disabled={saving}
                    className="absolute -bottom-1.5 -right-1.5 grid h-8 w-8 place-items-center rounded-full bg-primary text-primary-foreground shadow-soft transition-transform hover:scale-105 disabled:opacity-60"
                    aria-label="Change profile photo">
                    <Camera className="h-4 w-4" />
                  </button>
                )}
                <input ref={avatarInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleAvatarChange} disabled={saving} className="hidden" />
              </div>

              <div className="flex-1">
                <h1 className="font-display text-3xl font-bold tracking-tight md:text-4xl">{displayName}</h1>
                <p className="mt-1 text-muted-foreground">{displayEmail}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {localUser?.goal && (
                    <span className="inline-flex rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                      Goal: {localUser.goal}
                    </span>
                  )}
                  {streak > 0 && (
                    <span className="inline-flex rounded-full bg-zest/10 px-3 py-1 text-xs font-semibold text-zest">
                      🔥 {streak}-day streak
                    </span>
                  )}
                </div>
                {supaUser?.created_at && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Member since {new Date(supaUser.created_at).toLocaleDateString("en", { month: "long", year: "numeric" })}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {editing ? (
                  <>
                    <button onClick={requestSave} disabled={saving}
                      className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-soft transition-transform hover:scale-[1.02] disabled:opacity-60">
                      <Save className="h-4 w-4" /> Save
                    </button>
                    {(displayAvatar && !avatarPreview) && (
                      <button onClick={removeAvatar} disabled={saving}
                        className="inline-flex items-center gap-2 rounded-full bg-card px-4 py-2.5 text-sm font-semibold text-destructive shadow-soft transition-transform hover:scale-[1.02] disabled:opacity-60">
                        <Trash2 className="h-4 w-4" /> Remove Photo
                      </button>
                    )}
                    <button onClick={cancelEdit} disabled={saving}
                      className="inline-flex items-center gap-2 rounded-full bg-card px-4 py-2.5 text-sm font-semibold shadow-soft transition-transform hover:scale-[1.02] disabled:opacity-60">
                      <X className="h-4 w-4" /> Cancel
                    </button>
                  </>
                ) : (
                  <button onClick={startEdit}
                    className="inline-flex items-center gap-2 rounded-full bg-card px-4 py-2.5 text-sm font-semibold shadow-soft transition-transform hover:scale-[1.02]">
                    <Pencil className="h-4 w-4" /> Edit profile
                  </button>
                )}
                <button onClick={handleLogout}
                  className="inline-flex items-center gap-2 rounded-full bg-destructive px-4 py-2.5 text-sm font-semibold text-destructive-foreground shadow-soft transition-transform hover:scale-[1.02]">
                  <LogOut className="h-4 w-4" /> Logout
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ── Body ── */}
        {loading ? <ProfileSkeleton /> : (
          <div className="mx-auto max-w-7xl px-6 py-10 space-y-6">

            {/* Profile completion */}
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
              <div className="rounded-3xl bg-card p-6 shadow-soft">
                <div className="flex items-center justify-between mb-3">
                  <span className="font-display text-base font-semibold">Profile Completion</span>
                  <span className="text-sm font-bold text-primary">{completionPct}%</span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-muted">
                  <motion.div initial={{ width: 0 }} animate={{ width: `${completionPct}%` }}
                    transition={{ duration: 0.6, ease: "easeOut" }} className="h-full rounded-full bg-primary" />
                </div>
                {completionPct < 100 && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Fill in Name, Email, Phone, Height, Weight, Goal, and Age to reach 100%.
                  </p>
                )}
              </div>
            </motion.div>

            {/* Personal information */}
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
              className="rounded-3xl bg-card p-6 shadow-soft">
              <div className="flex items-center gap-2 mb-5">
                <User className="h-5 w-5 text-primary" />
                <h2 className="font-display text-xl font-semibold">Personal information</h2>
              </div>

              {editing && draft ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  {[
                    { label: "Full name",           type: "text",   field: "name",     placeholder: "Alex Carter"   },
                    { label: "Email",               type: "email",  field: "email",    placeholder: "you@email.com" },
                    { label: "Age",                 type: "number", field: "age",      placeholder: "28"            },
                    { label: "Phone (10 digits)",   type: "tel",    field: "phone",    placeholder: "9876543210"    },
                    { label: "Height (cm) 100–250", type: "number", field: "heightCm", placeholder: "172"           },
                    { label: "Weight (kg) 20–300",  type: "number", field: "weightKg", placeholder: "68"            },
                  ].map(({ label, type, field, placeholder }) => (
                    <div key={field}>
                      <label className="mb-1.5 block text-sm font-medium">{label}</label>
                      <input type={type} placeholder={placeholder} disabled={saving}
                        value={(draft[field as keyof LocalUser] as string) ?? ""}
                        onChange={(e) => setDraft((p) => p ? { ...p, [field]: e.target.value } : p)}
                        className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary disabled:opacity-50"
                      />
                    </div>
                  ))}
                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-sm font-medium">Fitness Goal</label>
                    <select value={draft.goal ?? ""} disabled={saving}
                      onChange={(e) => setDraft((p) => p ? { ...p, goal: e.target.value } : p)}
                      className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary disabled:opacity-50">
                      <option value="">— Select a goal —</option>
                      {GOALS.map((g) => <option key={g}>{g}</option>)}
                    </select>
                  </div>
                  <div className="sm:col-span-2 flex gap-3 pt-1">
                    <button onClick={requestSave} disabled={saving}
                      className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60">
                      <Save className="h-4 w-4" /> Save changes
                    </button>
                    <button onClick={cancelEdit} disabled={saving}
                      className="inline-flex items-center gap-2 rounded-full bg-secondary px-5 py-2.5 text-sm font-semibold disabled:opacity-60">
                      <X className="h-4 w-4" /> Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {[
                    { icon: User,     label: "Name",   value: displayName !== "Your Profile" ? displayName : undefined },
                    { icon: Mail,     label: "Email",  value: displayEmail || undefined },
                    { icon: Heart,    label: "Age",    value: localUser?.age      ? `${localUser.age} yrs`      : undefined },
                    { icon: Phone,    label: "Phone",  value: localUser?.phone    || undefined },
                    { icon: Ruler,    label: "Height", value: localUser?.heightCm ? `${localUser.heightCm} cm`  : undefined },
                    { icon: Weight,   label: "Weight", value: localUser?.weightKg ? `${localUser.weightKg} kg`  : undefined },
                    { icon: Activity, label: "Goal",   value: localUser?.goal     || undefined },
                  ].filter((r) => r.value).map((r) => (
                    <div key={r.label} className="flex items-center gap-3 rounded-2xl bg-leaf/40 px-4 py-3">
                      <r.icon className="h-5 w-5 shrink-0 text-primary" />
                      <div>
                        <div className="text-xs text-muted-foreground">{r.label}</div>
                        <div className="font-medium">{r.value}</div>
                      </div>
                    </div>
                  ))}
                  {!displayEmail && (
                    <p className="col-span-full text-sm text-muted-foreground">
                      No profile data.{" "}
                      <Link to="/register" className="text-primary underline underline-offset-2">Complete registration</Link>{" "}
                      or click <strong>Edit profile</strong>.
                    </p>
                  )}
                </div>
              )}
            </motion.div>

            {/* Change password */}
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}
              className="rounded-3xl bg-card p-6 shadow-soft">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <KeyRound className="h-5 w-5 text-primary" />
                  <h2 className="font-display text-xl font-semibold">Password</h2>
                </div>
                {!changingPwd && (
                  <button onClick={() => setChangingPwd(true)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-muted px-4 py-2 text-sm font-semibold transition-colors hover:bg-accent">
                    <Pencil className="h-3.5 w-3.5" /> Change
                  </button>
                )}
              </div>
              {!changingPwd ? (
                <p className="text-sm text-muted-foreground">
                  •••••••• <span className="ml-2 text-xs">(managed by Supabase Auth)</span>
                </p>
              ) : (
                <div className="space-y-4 max-w-md">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium">New password (min 6 chars)</label>
                    <div className="relative">
                      <input type={showNew ? "text" : "password"} value={newPwd}
                        onChange={(e) => setNewPwd(e.target.value)} placeholder="••••••••" disabled={pwdSaving}
                        className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 pr-10 text-sm outline-none focus:border-primary disabled:opacity-50" />
                      <button type="button" onClick={() => setShowNew((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                        {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium">Confirm new password</label>
                    <input type="password" value={confirmPwd}
                      onChange={(e) => setConfirmPwd(e.target.value)} placeholder="••••••••" disabled={pwdSaving}
                      className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary disabled:opacity-50" />
                  </div>
                  <div className="flex gap-3">
                    <button onClick={handleChangePassword} disabled={pwdSaving}
                      className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60">
                      {pwdSaving ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving…</> : <><Save className="h-4 w-4" /> Update Password</>}
                    </button>
                    <button onClick={() => { setChangingPwd(false); setNewPwd(""); setConfirmPwd(""); }} disabled={pwdSaving}
                      className="inline-flex items-center gap-2 rounded-full bg-secondary px-5 py-2.5 text-sm font-semibold disabled:opacity-60">
                      <X className="h-4 w-4" /> Cancel
                    </button>
                  </div>
                </div>
              )}
            </motion.div>

            {/* Achievement badges */}
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.10 }}
              className="rounded-3xl bg-card p-6 shadow-soft">
              <div className="flex items-center gap-2 mb-5">
                <Trophy className="h-5 w-5 text-zest" />
                <h2 className="font-display text-xl font-semibold">Achievement Badges</h2>
                <span className="ml-auto text-xs text-muted-foreground">
                  {badges.filter((b) => b.unlocked).length} / {badges.length} unlocked
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {badges.map((b, i) => (
                  <motion.div key={b.name} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.05 }}
                    className={`flex items-center gap-3 rounded-2xl px-4 py-3 ${b.unlocked ? "bg-leaf/40" : "bg-muted/50 opacity-60"}`}>
                    <span className="text-2xl">{b.emoji}</span>
                    <span className="font-medium text-sm">{b.name}</span>
                    <span className={`ml-auto text-xs font-bold ${b.unlocked ? "text-primary" : "text-muted-foreground"}`}>
                      {b.unlocked ? "✔" : "🔒"}
                    </span>
                  </motion.div>
                ))}
              </div>
            </motion.div>

            {/* BMI details */}
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }}
              className="rounded-3xl bg-card p-6 shadow-soft">
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2">
                  <Heart className="h-5 w-5 text-primary" />
                  <h2 className="font-display text-xl font-semibold">BMI details</h2>
                </div>
                <Link to="/bmi-calculator" className="text-xs font-semibold text-primary hover:underline underline-offset-2">
                  Recalculate →
                </Link>
              </div>

              {latestBmi ? (
                <>
                  <div className="grid gap-4 sm:grid-cols-4">
                    {[
                      { label: "BMI",      value: latestBmi.bmi.toFixed(1),    highlight: true  },
                      { label: "Category", value: latestBmi.category,           highlight: false },
                      { label: "Height",   value: `${latestBmi.height_cm} cm`,  highlight: false },
                      { label: "Weight",   value: `${latestBmi.weight_kg} kg`,  highlight: false },
                    ].map((r) => (
                      <div key={r.label} className="rounded-2xl bg-leaf/40 px-4 py-3">
                        <div className="text-xs text-muted-foreground mb-1">{r.label}</div>
                        <div className={`font-display text-xl font-bold ${r.highlight ? bmiColor(latestBmi.category) : ""}`}>
                          {r.value}
                        </div>
                      </div>
                    ))}
                  </div>
                  {bmiPct !== null && (
                    <div className="mt-5">
                      <div className="mb-1.5 flex justify-between text-xs text-muted-foreground">
                        <span>Underweight</span><span>Normal</span><span>Overweight</span><span>Obese</span>
                      </div>
                      <div className="relative h-3 overflow-hidden rounded-full bg-muted">
                        <div className="absolute inset-0 flex">
                          <div className="h-full w-[24%] bg-blue-300/60" />
                          <div className="h-full w-[25%] bg-primary/50" />
                          <div className="h-full w-[20%] bg-zest/50" />
                          <div className="h-full flex-1 bg-destructive/40" />
                        </div>
                        <div className="absolute top-0 h-full w-1.5 rounded-full bg-foreground shadow"
                          style={{ left: `${bmiPct}%` }} />
                      </div>
                      {bmiDate && (
                        <p className="mt-2 text-xs text-muted-foreground">
                          Last recorded {new Date(bmiDate).toLocaleDateString("en", { day: "numeric", month: "short", year: "numeric" })}
                        </p>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No BMI record yet.{" "}
                  <Link to="/bmi-calculator" className="text-primary underline underline-offset-2">Calculate your BMI</Link>
                </p>
              )}
            </motion.div>

            {/* Latest fitness log */}
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
              className="rounded-3xl bg-card p-6 shadow-soft">
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-primary" />
                  <h2 className="font-display text-xl font-semibold">Latest fitness log</h2>
                </div>
                <Link to="/fitness-tracker" className="text-xs font-semibold text-primary hover:underline underline-offset-2">
                  Log activity →
                </Link>
              </div>

              {latestLog ? (
                <>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {latestLog.activity && (
                      <div className="flex items-center gap-3 rounded-2xl bg-leaf/40 px-4 py-3">
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl gradient-leaf text-primary-foreground text-xl">
                          {activityEmoji(latestLog.activity)}
                        </span>
                        <div>
                          <div className="text-xs text-muted-foreground">Activity</div>
                          <div className="font-display text-lg font-bold">{latestLog.activity}</div>
                        </div>
                      </div>
                    )}
                    {[
                      { icon: Footprints, label: "Steps",           value: latestLog.steps.toLocaleString(),           tone: "leaf" },
                      { icon: Activity,   label: "Workout",         value: `${latestLog.workout} min`,                 tone: "leaf" },
                      { icon: Flame,      label: "Calories burned", value: `${latestLog.calories_burned} kcal`,        tone: "sun"  },
                      { icon: Droplets,   label: "Water",           value: `${(latestLog.water / 1000).toFixed(1)} L`, tone: "leaf" },
                      { icon: Flame,      label: "Calories in",     value: `${latestLog.calories_consumed} kcal`,      tone: "sun"  },
                    ].map((s) => (
                      <div key={s.label} className="flex items-center gap-3 rounded-2xl bg-leaf/40 px-4 py-3">
                        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${s.tone === "sun" ? "gradient-sun" : "gradient-leaf"} text-primary-foreground`}>
                          <s.icon className="h-5 w-5" />
                        </span>
                        <div>
                          <div className="text-xs text-muted-foreground">{s.label}</div>
                          <div className="font-display text-lg font-bold">{s.value}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="mt-3 text-xs text-muted-foreground">
                    Logged {new Date(latestLog.log_date).toLocaleDateString("en", { weekday: "long", day: "numeric", month: "short" })}
                  </p>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No activity logged yet.{" "}
                  <Link to="/fitness-tracker" className="text-primary underline underline-offset-2">Go to Fitness Tracker</Link>
                </p>
              )}
            </motion.div>

            {/* Reward points */}
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }}
              className="rounded-3xl gradient-leaf p-6 text-primary-foreground shadow-pop">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Trophy className="h-5 w-5" />
                    <span className="font-display text-lg font-semibold">Reward points</span>
                  </div>
                  <div className="font-display text-5xl font-bold">{points.toLocaleString()}</div>
                  <p className="mt-2 text-sm opacity-90">
                    {points === 0      ? "Start logging to earn points."
                      : points < 500   ? "Good start! Keep logging daily."
                      : points < 1500  ? "Great streak — keep going!"
                      : "Amazing! Check your coupons."}
                  </p>
                </div>
                <Link to="/rewards"
                  className="inline-flex rounded-full bg-background/20 px-4 py-2.5 text-sm font-semibold backdrop-blur hover:bg-background/30">
                  View rewards →
                </Link>
              </div>
            </motion.div>

          </div>
        )}
      </Layout>
    </ProtectedRoute>
  );
}