import { createFileRoute } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { Search, Sparkles } from "lucide-react";
import { Layout } from "@/components/fitbite/Layout";
import { FoodCard } from "@/components/fitbite/FoodCard";
import { foods, categories, type Category } from "@/lib/data";

export const Route = createFileRoute("/menu")({
  component: Menu,
  head: () => ({
    meta: [
      { title: "Menu — FitBite Healthy Food Delivery" },
      { name: "description", content: "Browse salads, protein bowls, smoothies, juices and more — every meal is nutritionist designed and calorie counted." },
    ],
  }),
});

function Menu() {
  const [cat, setCat] = useState<Category | "All">("All");
  const [q, setQ] = useState("");

  const filtered = useMemo(() => {
    return foods.filter((f) => (cat === "All" || f.category === cat) && (q === "" || f.name.toLowerCase().includes(q.toLowerCase())));
  }, [cat, q]);

  const aiPicks = foods.filter((f) => f.tags.includes("High Protein")).slice(0, 3);

  return (
    <Layout>
      <section className="border-b border-border/60 bg-leaf/40">
        <div className="mx-auto max-w-7xl px-6 py-14">
          <div className="inline-flex rounded-full bg-card px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary shadow-soft">
            Menu
          </div>
          <h1 className="mt-4 font-display text-4xl font-bold tracking-tight md:text-5xl">
            Order something <span className="text-gradient-leaf">good for you</span>
          </h1>
          <p className="mt-3 max-w-xl text-muted-foreground">
            Filter by category or search by name. Every dish is calorie-counted with full macros.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 pt-8">
        <div className="rounded-3xl bg-card p-5 shadow-soft md:p-6">
          <div className="flex flex-wrap items-start gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search meals..."
                className="w-full rounded-full border border-input bg-background py-2.5 pl-9 pr-4 text-sm outline-none focus:border-primary"
              />
            </div>
            <div className="-mx-1 flex flex-1 flex-wrap gap-2">
              {(["All", ...categories] as const).map((c) => (
                <button
                  key={c}
                  onClick={() => setCat(c)}
                  className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
                    cat === c ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-accent"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-10">
        <div className="mb-6 flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-full gradient-sun text-zest-foreground">
            <Sparkles className="h-4 w-4" />
          </span>
          <h2 className="font-display text-xl font-semibold">Recommended for your goal</h2>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {aiPicks.map((f, i) => <FoodCard key={f.id} food={f} index={i} />)}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 pb-20">
        <h2 className="mb-6 font-display text-xl font-semibold">
          {cat === "All" ? "All meals" : cat} · <span className="text-muted-foreground">{filtered.length} dishes</span>
        </h2>
        {filtered.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-border bg-card p-12 text-center text-muted-foreground">
            No meals match. Try clearing filters.
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((f, i) => <FoodCard key={f.id} food={f} index={i} />)}
          </div>
        )}
      </section>
    </Layout>
  );
}
