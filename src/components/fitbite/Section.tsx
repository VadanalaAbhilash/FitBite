export function Section({
  eyebrow, title, subtitle, children, className = "",
}: {
  eyebrow?: string; title?: string; subtitle?: string; children?: React.ReactNode; className?: string;
}) {
  return (
    <section className={`mx-auto max-w-7xl px-6 py-20 ${className}`}>
      {(eyebrow || title || subtitle) && (
        <div className="mb-10 max-w-2xl">
          {eyebrow && (
            <div className="mb-3 inline-flex rounded-full bg-leaf px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary">
              {eyebrow}
            </div>
          )}
          {title && <h2 className="font-display text-3xl font-bold tracking-tight md:text-4xl">{title}</h2>}
          {subtitle && <p className="mt-3 text-base text-muted-foreground md:text-lg">{subtitle}</p>}
        </div>
      )}
      {children}
    </section>
  );
}
