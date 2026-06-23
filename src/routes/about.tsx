import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Leaf, HeartPulse, Sparkles } from "lucide-react";
import { Layout } from "@/components/fitbite/Layout";

export const Route = createFileRoute("/about")({
  component: About,
  head: () => ({
    meta: [
      { title: "About FitBite — Healthy Food, Smart Fitness" },
      { name: "description", content: "FitBite combines healthy meal delivery with fitness rewards. Learn how we're rewriting food delivery." },
    ],
  }),
});

function About() {
  return (
    <Layout>
      <section className="border-b border-border/60 bg-leaf/40">
        <div className="mx-auto max-w-4xl px-6 py-20 text-center">
          <div className="inline-flex rounded-full bg-card px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary shadow-soft">
            Our mission
          </div>
          <h1 className="mt-5 font-display text-4xl font-bold tracking-tight md:text-6xl">
            Food delivery should make people <span className="text-gradient-leaf">healthier</span>.
          </h1>
          <p className="mt-5 text-lg text-muted-foreground">
            Most delivery apps push fast food that hurts your body. FitBite flips the model — we only deliver healthy meals, and we pay you back in real discounts when you move more.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-5 px-6 py-16 md:grid-cols-3">
        {[
          { icon: Leaf, t: "100% healthy menu", d: "No greasy fast food. Every dish is calorie-counted and nutritionist-approved." },
          { icon: HeartPulse, t: "Fitness in every order", d: "Steps, workouts, water, BMI — all in one place, working with what you eat." },
          { icon: Sparkles, t: "AI tuned to you", d: "Smart recommendations based on your goals, history and daily activity." },
        ].map((v) => (
          <div key={v.t} className="rounded-3xl bg-card p-6 shadow-soft">
            <span className="grid h-11 w-11 place-items-center rounded-2xl gradient-leaf text-primary-foreground">
              <v.icon className="h-5 w-5" />
            </span>
            <h3 className="mt-4 font-display text-lg font-semibold">{v.t}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{v.d}</p>
          </div>
        ))}
      </section>

      <section className="mx-auto max-w-5xl px-6 pb-20">
        <div className="rounded-3xl gradient-leaf p-10 text-primary-foreground shadow-pop md:p-14">
          <h2 className="font-display text-3xl font-bold md:text-4xl">Ready to eat better and earn more?</h2>
          <p className="mt-3 max-w-lg opacity-90">Join the FitBite community and turn healthy choices into real rewards.</p>
          <Link to="/register" className="mt-6 inline-flex items-center gap-2 rounded-full bg-background px-5 py-3 text-sm font-semibold text-foreground">
            Get started <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </Layout>
  );
}
