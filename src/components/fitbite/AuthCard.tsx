// ─── src/components/fitbite/AuthCard.tsx ─────────────────────────────────────
import { Link } from "@tanstack/react-router";
import { Leaf } from "lucide-react";

export function AuthCard({
  title, subtitle, children, footer,
}: {
  title: string; subtitle: string; children: React.ReactNode; footer?: React.ReactNode;
}) {
  return (
    <div className="grid min-h-[calc(100vh-4rem)] place-items-center bg-leaf/40 px-4 py-12">
      <div className="w-full max-w-md rounded-3xl bg-card p-8 shadow-pop">
        <Link to="/" className="mb-6 flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-xl gradient-leaf">
            <Leaf className="h-5 w-5 text-primary-foreground" />
          </span>
          <span className="font-display text-xl font-bold">
            Fit<span className="text-primary">Bite</span>
          </span>
        </Link>
        <h1 className="font-display text-2xl font-bold">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
        <div className="mt-6">{children}</div>
        {footer && (
          <div className="mt-6 text-center text-sm text-muted-foreground">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function Field({
  label, className = "", ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      <input
        {...props}
        className={`w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm outline-none ring-ring/30 transition focus:border-primary focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
      />
    </label>
  );
}