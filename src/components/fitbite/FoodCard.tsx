import { Flame, Plus, Star } from "lucide-react";
import { motion } from "framer-motion";
import type { Food } from "@/lib/data";
import { cartStore } from "@/lib/cart-store";

export function FoodCard({ food, index = 0 }: { food: Food; index?: number }) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ duration: 0.4, delay: index * 0.04 }}
      className="group flex flex-col overflow-hidden rounded-3xl bg-card shadow-soft transition-shadow hover:shadow-pop"
    >
      <div className="relative aspect-[5/4] overflow-hidden bg-leaf">
        <img src={food.image} alt={food.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        <span className="absolute left-3 top-3 flex items-center gap-1 rounded-full bg-background/90 px-2.5 py-1 text-xs font-semibold backdrop-blur">
          <Flame className="h-3.5 w-3.5 text-zest" /> {food.calories} kcal
        </span>
        <span className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-background/90 px-2.5 py-1 text-xs font-semibold backdrop-blur">
          <Star className="h-3.5 w-3.5 fill-zest text-zest" /> {food.rating}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-semibold leading-tight">{food.name}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{food.tagline}</p>
          </div>
          <div className="text-right">
            <div className="font-display text-lg font-bold">₹{food.price.toFixed(2)}</div>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <NutBlock label="Protein" value={`${food.protein}g`} />
          <NutBlock label="Carbs" value={`${food.carbs}g`} />
          <NutBlock label="Fat" value={`${food.fat}g`} />
        </div>
        <button onClick={() => cartStore.add(food)} className="mt-5 inline-flex items-center justify-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-transform hover:scale-[1.02]">
          <Plus className="h-4 w-4" /> Add to cart
        </button>
      </div>
    </motion.article>
  );
}

function NutBlock({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-leaf/60 py-2">
      <div className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="text-sm font-bold">{value}</div>
    </div>
  );
}
