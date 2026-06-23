// ─── src/components/fitbite/BMIStatusCard.tsx ────────────────────────────────
import { Heart, ArrowRight } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { motion } from "framer-motion";

interface Props {
  bmi:        number;
  idealMin:   number;
  idealMax:   number;
  className?: string;
}

function bmiInfo(bmi: number): { label: string; color: string } {
  if (bmi < 18.5) return { label: "Underweight",        color: "text-yellow-200" };
  if (bmi < 25)   return { label: "Healthy — keep going!", color: "text-green-100"  };
  if (bmi < 30)   return { label: "Overweight",          color: "text-orange-100" };
  return           { label: "Obese",                     color: "text-red-100"    };
}

function bmiProgressPercent(bmi: number): number {
  // Maps BMI 10–40 → 0–100% for the progress bar
  return Math.min(100, Math.max(0, ((bmi - 10) / 30) * 100));
}

export function BMIStatusCard({ bmi, idealMin, idealMax, className = "" }: Props) {
  const info    = bmiInfo(bmi);
  const percent = bmiProgressPercent(bmi);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4, scale: 1.02 }}
      viewport={{ once: true }}
      transition={{ duration: 0.25 }}
      className={`rounded-3xl gradient-leaf p-6 text-primary-foreground shadow-pop ${className}`}
    >
      {/* Icon */}
      <div className="grid h-12 w-12 place-items-center rounded-2xl bg-white/20">
        <Heart className="h-6 w-6" aria-hidden="true" />
      </div>

      {/* Label */}
      <div className="mt-3 text-sm opacity-90">Your BMI</div>

      {/* Value */}
      <div className="font-display text-3xl font-bold">
        {Number(bmi).toFixed(1)}
      </div>

      {/* Color-coded status */}
      <div className={`mt-1 text-xs font-semibold ${info.color}`}>
        {info.label}
      </div>

      {/* Ideal range */}
      <div className="mt-1 text-xs opacity-80">
        Ideal weight: {idealMin}–{idealMax} kg
      </div>

      {/* BMI Progress Bar */}
      <div className="mt-3">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/20">
          <motion.div
            className="h-full rounded-full bg-white/70"
            initial={{ width: 0 }}
            whileInView={{ width: `${percent}%` }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, ease: "easeOut" }}
          />
        </div>
        {/* Healthy zone markers */}
        <div className="relative mt-0.5 h-2 w-full">
          {/* 18.5 marker → ~28.3% */}
          <span className="absolute text-[10px] opacity-60" style={{ left: "28.3%" }}>18.5</span>
          {/* 25 marker → ~50% */}
          <span className="absolute text-[10px] opacity-60" style={{ left: "50%" }}>25</span>
          {/* 30 marker → ~66.7% */}
          <span className="absolute text-[10px] opacity-60" style={{ left: "66.7%" }}>30</span>
        </div>
      </div>

      {/* CTA */}
      <Link
        to="/bmi-calculator"
        className="mt-5 inline-flex items-center gap-2 rounded-full bg-white/20 px-4 py-2 text-sm font-semibold transition-all hover:bg-white/30"
      >
        Recalculate <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
      </Link>
    </motion.div>
  );
}