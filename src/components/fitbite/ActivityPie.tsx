// ─── components/fitbite/ActivityPie.tsx ──────────────────────────────────────
// Pure SVG donut chart — no extra library. Shows activity type distribution.
import { motion } from "framer-motion";
import { PieChart } from "lucide-react";

export type ActivitySlice = {
  label:   string;
  count:   number;
  emoji:   string;
};

interface Props {
  slices:    ActivitySlice[];
  className?: string;
}

// Colour palette that matches FitBite's CSS variables via Tailwind classes
const COLORS = [
  "#22c55e",   // green  — primary
  "#f59e0b",   // amber  — zest
  "#3b82f6",   // blue
  "#a855f7",   // purple
  "#ef4444",   // red
  "#14b8a6",   // teal
  "#f97316",   // orange
];

function buildArcs(slices: ActivitySlice[], r: number, cx: number, cy: number) {
  const total = slices.reduce((s, sl) => s + sl.count, 0);
  if (total === 0) return [];

  const arcs: {
    path:  string;
    color: string;
    slice: ActivitySlice;
    pct:   number;
  }[] = [];

  let angle = -Math.PI / 2;   // start at 12 o'clock

  for (let i = 0; i < slices.length; i++) {
    const slice    = slices[i];
    const pct      = slice.count / total;
    const sweep    = pct * 2 * Math.PI;
    const endAngle = angle + sweep;

    const x1 = cx + r * Math.cos(angle);
    const y1 = cy + r * Math.sin(angle);
    const x2 = cx + r * Math.cos(endAngle);
    const y2 = cy + r * Math.sin(endAngle);
    const large = sweep > Math.PI ? 1 : 0;

    const path = [
      `M ${cx} ${cy}`,
      `L ${x1} ${y1}`,
      `A ${r} ${r} 0 ${large} 1 ${x2} ${y2}`,
      "Z",
    ].join(" ");

    arcs.push({ path, color: COLORS[i % COLORS.length], slice, pct });
    angle = endAngle;
  }

  return arcs;
}

export function ActivityPie({ slices, className = "" }: Props) {
  const total = slices.reduce((s, sl) => s + sl.count, 0);
  const arcs  = buildArcs(slices, 60, 80, 80);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className={`rounded-3xl bg-card p-6 shadow-soft ${className}`}
    >
      <div className="flex items-center gap-2 mb-5">
        <PieChart className="h-5 w-5 text-primary" />
        <h3 className="font-display text-lg font-semibold">Activity Distribution</h3>
        <span className="ml-auto text-xs text-muted-foreground">{total} sessions</span>
      </div>

      {total === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-8">
          No activity data yet. Log workouts to see your distribution.
        </p>
      ) : (
        <div className="flex items-center gap-6">
          {/* Donut SVG */}
          <div className="relative shrink-0">
            <svg width="160" height="160">
              {arcs.map((arc, i) => (
                <motion.path
                  key={arc.slice.label}
                  d={arc.path}
                  fill={arc.color}
                  opacity={0.9}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.9 }}
                  transition={{ delay: i * 0.08 }}
                />
              ))}
              {/* Donut hole */}
              <circle cx="80" cy="80" r="38" fill="var(--card, white)" />
              {/* Centre label */}
              <text x="80" y="76" textAnchor="middle" fontSize="11" fill="currentColor" opacity="0.5">
                Total
              </text>
              <text x="80" y="92" textAnchor="middle" fontSize="18" fontWeight="700" fill="currentColor">
                {total}
              </text>
            </svg>
          </div>

          {/* Legend */}
          <div className="flex-1 space-y-2.5">
            {arcs.map((arc) => (
              <div key={arc.slice.label} className="flex items-center gap-2.5">
                <span
                  className="h-3 w-3 shrink-0 rounded-full"
                  style={{ backgroundColor: arc.color }}
                />
                <span className="flex-1 text-sm font-medium truncate">
                  {arc.slice.emoji} {arc.slice.label}
                </span>
                <span className="text-xs font-bold tabular-nums text-muted-foreground">
                  {Math.round(arc.pct * 100)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}