// ─── lib/streak.ts ────────────────────────────────────────────────────────────
// Calculates the current consecutive-day streak from an array of log dates.

/**
 * Given an array of ISO date strings (e.g. "2025-06-15"), returns how many
 * consecutive days ending today (or yesterday) the user has logged activity.
 *
 * Rules:
 *  - Dates are deduplicated and sorted newest-first.
 *  - A streak starts from today; if today has no entry, we check whether
 *    yesterday has one (so logging yesterday still shows the live streak).
 *  - Each step back must be exactly 1 calendar day.
 */
export function calculateStreak(dates: string[]): number {
  if (!dates || dates.length === 0) return 0;

  // Deduplicate and normalise to "YYYY-MM-DD"
  const unique = [...new Set(dates.map((d) => d.split("T")[0]))].sort(
    (a, b) => (a < b ? 1 : -1)           // newest first
  );

  const today     = toLocal(new Date());
  const yesterday = toLocal(addDays(new Date(), -1));

  // Streak must begin from today or yesterday
  const seed = unique[0];
  if (seed !== today && seed !== yesterday) return 0;

  let streak = 1;
  let prev   = seed;

  for (let i = 1; i < unique.length; i++) {
    const expected = toLocal(addDays(fromLocal(prev), -1));
    if (unique[i] === expected) {
      streak++;
      prev = unique[i];
    } else {
      break;
    }
  }

  return streak;
}

/** Returns emoji label for a streak count */
export function streakLabel(streak: number): string {
  if (streak === 0)  return "No streak yet";
  if (streak < 3)    return `🔥 ${streak} Day${streak > 1 ? "s" : ""}`;
  if (streak < 7)    return `🔥 ${streak} Days`;
  if (streak < 30)   return `🔥🔥 ${streak} Days`;
  return               `🔥🔥🔥 ${streak} Days`;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function toLocal(date: Date): string {
  const y  = date.getFullYear();
  const m  = String(date.getMonth() + 1).padStart(2, "0");
  const d  = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function fromLocal(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}