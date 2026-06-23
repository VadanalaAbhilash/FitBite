// ─── src/components/fitbite/WeeklyChart.tsx ──────────────────────────────────
// Pure CSS animated bar chart — no extra library needed.
// Zero-value days render a subtle ghost stub so the chart is never blank.
import { motion } from "framer-motion";

export type ChartDay = {
  day:   string;
  value: number;
  goal?: number;
};

interface Props {
  title:      string;
  subtitle?:  string;
  data:       ChartDay[];
  maxVal:     number;
  format:     (v: number) => string;
  tone?:      "primary" | "zest";
  className?: string;
}

export function WeeklyChart({
  title, subtitle, data, maxVal, format, tone = "primary", className = "",
}: Props) {
  const grad    = tone === "zest" ? "gradient-sun" : "gradient-leaf";
  const hasData = data.some((d) => d.value > 0);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className={`rounded-3xl bg-card p-6 shadow-soft ${className}`}
    >
      <div className="mb-5">
        <h3 className="font-display text-lg font-semibold">{title}</h3>
        {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
      </div>

      {!hasData ? (
        <div className="flex h-40 flex-col items-center justify-center gap-2 rounded-2xl bg-muted/40">
          <span className="text-2xl">📊</span>
          <p className="text-xs text-muted-foreground text-center max-w-45">
            No data yet. Log activity to see your progress here.
          </p>
        </div>
      ) : (
        <div className="flex h-40 items-end gap-1.5">
          {data.map((d, i) => {
            const pct     = maxVal > 0 ? Math.min((d.value / maxVal) * 100, 100) : 0;
            const goalPct = d.goal && maxVal > 0 ? Math.min((d.goal / maxVal) * 100, 100) : null;
            const metGoal = d.goal ? d.value >= d.goal : d.value > 0;
            const isEmpty = d.value === 0;
            const isToday = d.day === TODAY_LABEL;

            return (
              <div key={`${d.day}-${i}`} className="relative flex flex-1 flex-col items-center gap-1">
                {/* Value label */}
                <div className="text-[10px] font-medium text-muted-foreground mb-1 h-3">
                  {isEmpty ? "—" : format(d.value)}
                </div>

                {/* Bar area */}
                <div className="relative w-full flex-1 flex items-end">
                  {goalPct !== null && (
                    <div
                      className="absolute left-0 right-0 border-t border-dashed border-muted-foreground/40 z-10"
                      style={{ bottom: `${goalPct}%` }}
                    />
                  )}
                  {isEmpty ? (
                    <div className="w-full rounded-t-lg bg-muted/50 border border-dashed border-border" style={{ height: 6 }} />
                  ) : (
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${pct}%` }}
                      whileHover={{
                        scaleY: 1.05,
                      }}
                      transition={{ duration: 0.6, delay: i * 0.06, ease: "easeOut" }}
                      className={`w-full rounded-t-lg origin-bottom ${metGoal ? grad : "bg-muted"}`}
                      style={{ minHeight: 6 }}
                    />
                  )}
                </div>

                <span
                  className={`text-[10px] ${
                    isToday ? "font-bold text-primary" : "text-muted-foreground"
                  }`}
                >
                  {isToday ? "Today" : d.day}
                </span>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1"><span className="inline-block h-2 w-2 rounded-full bg-primary" /> Met goal</span>
        <span className="flex items-center gap-1"><span className="inline-block h-2 w-2 rounded-full bg-muted border border-border" /> Below goal</span>
        <span className="flex items-center gap-1"><span className="inline-block h-px w-4 border-t border-dashed border-muted-foreground/60" /> Target</span>
      </div>
    </motion.div>
  );
}

const TODAY_LABEL = new Date().toLocaleDateString("en-US", { weekday: "short" });