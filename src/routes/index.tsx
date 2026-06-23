import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Activity, Trophy, Sparkles, Apple, Footprints, Droplets, Brain, ChevronRight } from "lucide-react";
import heroBowl from "@/assets/hero-bowl.jpg";
import { Layout } from "@/components/fitbite/Layout";
import { Section } from "@/components/fitbite/Section";
import { FoodCard } from "@/components/fitbite/FoodCard";
import { foods } from "@/lib/data";

export const Route = createFileRoute("/")({
  component: Home,
  head: () => ({
    meta: [
      { title: "FitBite — Healthy Food Delivery Rewarded by Fitness" },
      { name: "description", content: "Order nutritious meals, hit your fitness goals, and unlock discounts. FitBite turns healthy living into rewards." },
    ],
  }),
});

function Home() {
  return (
    <Layout>
      <Hero />
      <Trust />
      <Features />
      <PopularMeals />
      <FitnessTrackerSection />
      <HowItWorks />
      <Cta />
    </Layout>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0 -z-10 bg-linear-to-b from-leaf/60 via-background to-background" />
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-16 md:grid-cols-2 md:py-24">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="inline-flex items-center gap-2 rounded-full bg-card px-3 py-1.5 text-xs font-semibold shadow-soft">
            <Sparkles className="h-3.5 w-3.5 text-zest" />
            AI-powered meals, fitness-fueled discounts
          </div>
          <h1 className="mt-5 font-display text-4xl font-bold leading-[1.05] tracking-tight md:text-6xl">
            Eat fresh.<br />
            Move more.<br />
            <span className="text-gradient-leaf">Earn rewards.</span>
          </h1>
          <p className="mt-5 max-w-md text-base text-muted-foreground md:text-lg">
            FitBite delivers nutritionist-designed meals and turns every step,
            workout, and water bottle into real discounts.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              to="/menu"
              className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-soft transition-transform hover:scale-[1.02]"
            >
              Order healthy <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 rounded-full bg-card px-5 py-3 text-sm font-semibold shadow-soft transition-transform hover:scale-[1.02]"
            >
              See dashboard <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-8 flex items-center gap-6 text-xs text-muted-foreground">
            <div><strong className="block font-display text-xl text-foreground">120k+</strong>healthy meals delivered</div>
            <div className="h-8 w-px bg-border" />
            <div><strong className="block font-display text-xl text-foreground">4.9★</strong>average user rating</div>
            <div className="hidden h-8 w-px bg-border sm:block" />
            <div className="hidden sm:block"><strong className="block font-display text-xl text-foreground">38%</strong>avg discount earned</div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.1 }}
          className="relative"
        >
          <div className="relative aspect-square overflow-hidden rounded-4xl shadow-pop">
            <img src={heroBowl} alt="Healthy protein bowl with green smoothie" className="h-full w-full object-cover" />
          </div>
          <FloatingBadge className="absolute -left-3 top-6" icon={Footprints} title="9,420 steps" sub="+12% discount unlocked" />
          <FloatingBadge className="absolute -right-2 bottom-10" icon={Trophy} tone="zest" title="Streak +7" sub="Healthy week" />
        </motion.div>
      </div>
    </section>
  );
}

function FloatingBadge({
  className = "", icon: Icon, title, sub, tone = "primary",
}: {
  className?: string; icon: typeof Footprints; title: string; sub: string; tone?: "primary" | "zest";
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4, duration: 0.5 }}
      className={`flex items-center gap-3 rounded-2xl bg-card px-4 py-3 shadow-pop ${className}`}
    >
      <span className={`grid h-10 w-10 place-items-center rounded-xl ${tone === "zest" ? "gradient-sun" : "gradient-leaf"} text-primary-foreground`}>
        <Icon className="h-5 w-5" />
      </span>
      <div>
        <div className="text-sm font-semibold">{title}</div>
        <div className="text-xs text-muted-foreground">{sub}</div>
      </div>
    </motion.div>
  );
}

function Trust() {
  const items = ["Nutritionist verified", "Fresh in 30 min", "Carbon neutral delivery", "Plastic-free packaging", "AI meal coach"];
  return (
    <div className="border-y border-border/60 bg-cream">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-10 gap-y-3 px-6 py-5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
        {items.map((i) => <span key={i}>{i}</span>)}
      </div>
    </div>
  );
}

function Features() {
  const items = [
    { icon: Apple, title: "Only healthy menus", desc: "No greasy fast food. Every meal is nutritionist designed and calorie counted." },
    { icon: Brain, title: "AI meal recommendations", desc: "Suggestions tuned to your BMI, fitness goal, and order history." },
    { icon: Activity, title: "Fitness tracking", desc: "Log steps, workouts and water. Get smart daily insights." },
    { icon: Trophy, title: "Real fitness rewards", desc: "Hit step and workout goals to unlock real discount coupons." },
    { icon: Droplets, title: "Hydration coach", desc: "Daily water goals with gentle reminders and a visual ring." },
    { icon: Sparkles, title: "Gamified streaks", desc: "Earn badges, climb the leaderboard, build healthy habits." },
  ];
  return (
    <Section eyebrow="Why FitBite" title="Healthy food meets a smarter fitness coach" subtitle="A single app that delivers fresh meals, tracks your activity, and pays you back for staying consistent.">
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((f, i) => (
          <motion.div
            key={f.title}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: i * 0.05 }}
            className="rounded-3xl bg-card p-6 shadow-soft transition-shadow hover:shadow-pop"
          >
            <span className="grid h-11 w-11 place-items-center rounded-2xl gradient-leaf text-primary-foreground">
              <f.icon className="h-5 w-5" />
            </span>
            <h3 className="mt-4 font-display text-lg font-semibold">{f.title}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{f.desc}</p>
          </motion.div>
        ))}
      </div>
    </Section>
  );
}

function PopularMeals() {
  return (
    <Section eyebrow="Today's healthy picks" title="Trending meals">
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {foods.slice(0, 6).map((f, i) => <FoodCard key={f.id} food={f} index={i} />)}
      </div>
      <div className="mt-10 text-center">
        <Link to="/menu" className="inline-flex items-center gap-2 rounded-full bg-card px-5 py-3 text-sm font-semibold shadow-soft hover:shadow-pop">
          See full menu <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </Section>
  );
}

function FitnessTrackerSection() {
  // FIX 1: Renamed `steps` → `dailySteps` to prevent variable name collision
  // with any `steps` variable used elsewhere in this file (e.g. HowItWorks).
  const [dailySteps, setDailySteps] = useState(0);
  const [distance, setDistance] = useState(0);
  const [workout, setWorkout] = useState(0);
  const [caloriesBurned, setCaloriesBurned] = useState(0);
  const [water, setWater] = useState(0);
  // FIX 2: Replaced localStorage (unavailable in SSR / certain environments)
  // with React state to store the saved confirmation message.
  const [savedMessage, setSavedMessage] = useState("");

  const saveFitness = () => {
    // FIX 3: Replaced browser `alert()` (blocks UI, unavailable in some
    // environments) with an inline state-driven confirmation message.
    setSavedMessage(`Activity saved at ${new Date().toLocaleString()}`);
    setTimeout(() => setSavedMessage(""), 4000);
  };

  return (
    <div className="bg-leaf/40">
      <Section eyebrow="Daily Activity" title="Log your fitness" subtitle="Track your steps, workouts, and water intake to unlock rewards and stay on top of your goals.">
        <div className="mx-auto max-w-2xl">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4 }}
            className="rounded-3xl bg-card p-8 shadow-soft space-y-5"
          >
            <div>
              <label className="font-medium">Daily Steps</label>
              <input
                type="number"
                value={dailySteps}
                onChange={(e) => setDailySteps(Number(e.target.value))}
                className="mt-2 w-full rounded-xl border p-3 bg-background"
              />
            </div>
            <div>
              <label className="font-medium">Distance Walked (km)</label>
              <input
                type="number"
                value={distance}
                onChange={(e) => setDistance(Number(e.target.value))}
                className="mt-2 w-full rounded-xl border p-3 bg-background"
              />
            </div>
            <div>
              <label className="font-medium">Workout Minutes</label>
              <input
                type="number"
                value={workout}
                onChange={(e) => setWorkout(Number(e.target.value))}
                className="mt-2 w-full rounded-xl border p-3 bg-background"
              />
            </div>
            <div>
              <label className="font-medium">Calories Burned</label>
              <input
                type="number"
                value={caloriesBurned}
                onChange={(e) => setCaloriesBurned(Number(e.target.value))}
                className="mt-2 w-full rounded-xl border p-3 bg-background"
              />
            </div>
            <div>
              <label className="font-medium">Water Intake (ml)</label>
              <input
                type="number"
                value={water}
                onChange={(e) => setWater(Number(e.target.value))}
                className="mt-2 w-full rounded-xl border p-3 bg-background"
              />
            </div>
            {savedMessage && (
              <p className="text-sm font-medium text-primary">{savedMessage}</p>
            )}
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={saveFitness}
                className="rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground hover:scale-[1.02] transition-transform"
              >
                Save Activity
              </button>
              <Link
                to="/fitness-tracker"
                className="inline-flex items-center gap-2 rounded-full bg-card border border-border px-6 py-3 text-sm font-semibold shadow-soft hover:shadow-pop"
              >
                Full tracker <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </motion.div>
        </div>
      </Section>
    </div>
  );
}

function HowItWorks() {
  const howItWorksSteps = [
    { n: "01", t: "Tell us your goal", d: "Weight loss, muscle gain, diabetic-friendly — we'll calibrate your plan." },
    { n: "02", t: "Order & enjoy", d: "Pick from chef-crafted bowls, salads, smoothies and more." },
    { n: "03", t: "Move your body", d: "Walk, run, lift — log activity manually or sync your tracker." },
    { n: "04", t: "Unlock rewards", d: "Hit goals to unlock real discount codes for your next order." },
  ];
  return (
    <div className="bg-leaf/40">
      <Section eyebrow="How it works" title="From fork to finish line in 4 steps">
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {howItWorksSteps.map((s, i) => (
            <motion.div
              key={s.n}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.06 }}
              className="rounded-3xl bg-card p-6 shadow-soft"
            >
              <div className="font-display text-3xl font-bold text-primary/30">{s.n}</div>
              <h3 className="mt-2 font-display text-lg font-semibold">{s.t}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{s.d}</p>
            </motion.div>
          ))}
        </div>
      </Section>
    </div>
  );
}

function Cta() {
  return (
    <Section>
      <div className="relative overflow-hidden rounded-4xl gradient-leaf px-8 py-14 text-primary-foreground md:px-14 md:py-20">
        <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-zest/30 blur-3xl" />
        <div className="relative max-w-2xl">
          <h2 className="font-display text-3xl font-bold md:text-5xl">
            Your healthiest year starts on the next plate.
          </h2>
          <p className="mt-4 text-base opacity-90 md:text-lg">
            Join thousands using FitBite to eat well, move more, and pay less for healthy food.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link to="/register" className="inline-flex items-center gap-2 rounded-full bg-background px-5 py-3 text-sm font-semibold text-foreground hover:scale-[1.02]">
              Create free account <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/menu" className="inline-flex items-center gap-2 rounded-full border border-primary-foreground/40 px-5 py-3 text-sm font-semibold hover:bg-primary-foreground/10">
              Browse menu
            </Link>
          </div>
        </div>
      </div>
    </Section>
  );
}
