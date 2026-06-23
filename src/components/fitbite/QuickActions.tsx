// ─── src/components/fitbite/QuickActions.tsx ─────────────────────────────────
import { motion } from "framer-motion";
import { Link } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";

export interface QuickAction {
  to:    string;
  icon:  LucideIcon;
  label: string;
  grad:  string;
}

interface Props {
  actions:    QuickAction[];
  className?: string;
}

export function QuickActions({ actions, className = "" }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4, scale: 1.01 }}
      viewport={{ once: true }}
      transition={{ duration: 0.25 }}
      className={`rounded-3xl bg-card p-6 shadow-soft ${className}`}
    >
      <h3 className="font-display text-lg font-semibold mb-4">Quick Actions</h3>

      {/* Empty state */}
      {actions.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <span className="text-4xl" aria-hidden="true">⚡</span>
          <p className="mt-3 font-semibold">No quick actions available</p>
          <p className="text-sm text-muted-foreground">
            Actions will appear here when available.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {actions.map(({ to, icon: Icon, label, grad }) => (
            <motion.div
              key={to}
              whileHover={{ y: -4, scale: 1.03 }}
              transition={{ duration: 0.2 }}
            >
              <Link
                to={to}
                className="flex flex-col items-center gap-2 rounded-2xl bg-muted/50 px-4 py-4 text-center text-sm font-semibold transition-all hover:shadow-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span className={`grid h-12 w-12 place-items-center rounded-xl ${grad} text-primary-foreground`}>
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </span>
                {label}
              </Link>
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
}