import type { LucideIcon } from "lucide-react";

export function StatCard({
  icon: Icon, label, value, sub, progress, tone = "primary",
}: {
  icon: LucideIcon; label: string; value: string; sub?: string; progress?: number; tone?: "primary" | "zest";
}) {
  const toneBg = tone === "zest" ? "gradient-sun" : "gradient-leaf";
  return (
    <div className="rounded-3xl bg-card p-5 shadow-soft">
      <div className="flex items-center justify-between">
        <span className={`grid h-10 w-10 place-items-center rounded-xl ${toneBg} text-primary-foreground`}>
          <Icon className="h-5 w-5" />
        </span>
        {sub && <span className="text-xs font-medium text-muted-foreground">{sub}</span>}
      </div>
      <div className="mt-4 text-sm text-muted-foreground">{label}</div>
      <div className="font-display text-2xl font-bold">{value}</div>
      {progress !== undefined && (
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
          <div className={`h-full rounded-full ${toneBg}`} style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} />
        </div>
      )}
    </div>
  );
}
