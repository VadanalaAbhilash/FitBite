import { createFileRoute, Link } from "@tanstack/react-router";
import { Minus, Plus, Trash2, ShoppingBag, BadgePercent } from "lucide-react";
import { useState } from "react";
import { Layout } from "@/components/fitbite/Layout";
import { cartStore, useCart } from "@/lib/cart-store";

export const Route = createFileRoute("/cart")({
  component: CartPage,
  head: () => ({ meta: [{ title: "Cart — FitBite" }] }),
});

const COUPONS: Record<string, number> = { STEP5K: 0.05, STEP10K: 0.15, GOAL30: 0.25 };

function CartPage() {
  const cart = useCart();
  const [code, setCode] = useState("");
  const [applied, setApplied] = useState<{ code: string; pct: number } | null>(null);

  const subtotal = cart.reduce((s, c) => s + c.food.price * c.qty, 0);
  const discount = applied ? subtotal * applied.pct : 0;
  const delivery = subtotal > 0 ? 49 : 0;
  const total = subtotal - discount + delivery;

  return (
    <Layout>
      <section className="border-b border-border/60 bg-leaf/40">
        <div className="mx-auto max-w-7xl px-6 py-12">
          <h1 className="font-display text-3xl font-bold md:text-4xl">Your cart</h1>
          <p className="mt-2 text-muted-foreground">Review your healthy choices and check out.</p>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-8 px-6 py-12 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {cart.length === 0 ? (
            <div className="grid place-items-center rounded-3xl border border-dashed border-border bg-card p-16 text-center">
              <ShoppingBag className="h-10 w-10 text-muted-foreground" />
              <h3 className="mt-4 font-display text-xl font-semibold">Your cart is empty</h3>
              <p className="mt-1 text-sm text-muted-foreground">Add a few healthy bowls to get started.</p>
              <Link to="/menu" className="mt-5 inline-flex rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground">Browse menu</Link>
            </div>
          ) : (
            cart.map((c) => (
              <div key={c.food.id} className="flex items-center gap-4 rounded-3xl bg-card p-4 shadow-soft">
                <img src={c.food.image} alt={c.food.name} className="h-20 w-20 rounded-2xl object-cover" loading="lazy" />
                <div className="flex-1">
                  <div className="font-display text-base font-semibold">{c.food.name}</div>
                  <div className="text-xs text-muted-foreground">{c.food.calories} kcal · {c.food.protein}g protein</div>
                  <div className="mt-2 font-display text-base font-bold">₹{(c.food.price * c.qty).toFixed(2)}</div>
                </div>
                <div className="flex items-center gap-2 rounded-full bg-secondary p-1">
                  <button onClick={() => cartStore.setQty(c.food.id, c.qty - 1)} className="grid h-7 w-7 place-items-center rounded-full bg-card"><Minus className="h-3.5 w-3.5" /></button>
                  <span className="w-6 text-center text-sm font-semibold">{c.qty}</span>
                  <button onClick={() => cartStore.setQty(c.food.id, c.qty + 1)} className="grid h-7 w-7 place-items-center rounded-full bg-card"><Plus className="h-3.5 w-3.5" /></button>
                </div>
                <button onClick={() => cartStore.remove(c.food.id)} className="grid h-9 w-9 place-items-center rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive" aria-label="Remove">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>

        <aside className="h-fit rounded-3xl bg-card p-6 shadow-soft">
          <h3 className="font-display text-lg font-semibold">Order summary</h3>
          <div className="mt-4 space-y-2 text-sm">
            <Row label="Subtotal" value={`₹${subtotal.toFixed(2)}`} />
            {applied && <Row label={`Coupon (${applied.code})`} value={`- ₹${discount.toFixed(2)}`} accent />}
            <Row label="Delivery" value={`₹${delivery.toFixed(2)}`} />
            <div className="my-3 h-px bg-border" />
            <Row label="Total" value={`₹${total.toFixed(2)}`} bold />
          </div>
          <div className="mt-5">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Have a coupon?</label>
            <div className="mt-2 flex gap-2">
              <div className="relative flex-1">
                <BadgePercent className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="STEP10K" className="w-full rounded-full border border-input bg-background py-2 pl-9 pr-3 text-sm uppercase outline-none focus:border-primary" />
              </div>
              <button
                onClick={() => COUPONS[code] && setApplied({ code, pct: COUPONS[code] })}
                className="rounded-full bg-secondary px-4 text-sm font-semibold hover:bg-accent"
              >
                Apply
              </button>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Try <span className="font-semibold">STEP10K</span> for 15% off.</p>
          </div>
          <button disabled={cart.length === 0} className="mt-6 w-full rounded-full bg-primary py-3 text-sm font-semibold text-primary-foreground disabled:opacity-50">
            Secure checkout
          </button>
        </aside>
      </section>
    </Layout>
  );
}

function Row({ label, value, bold, accent }: { label: string; value: string; bold?: boolean; accent?: boolean }) {
  return (
    <div className={`flex justify-between ${bold ? "text-base font-display font-bold" : ""} ${accent ? "text-primary" : ""}`}>
      <span>{label}</span><span>{value}</span>
    </div>
  );
}
