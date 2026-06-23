import { useSyncExternalStore } from "react";
import type { Food } from "./data";

export type CartItem = { food: Food; qty: number };

let cart: CartItem[] = [];
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

export const cartStore = {
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  get() {
    return cart;
  },
  add(food: Food) {
    const existing = cart.find((c) => c.food.id === food.id);
    if (existing) {
      cart = cart.map((c) =>
        c.food.id === food.id ? { ...c, qty: c.qty + 1 } : c,
      );
    } else {
      cart = [...cart, { food, qty: 1 }];
    }
    emit();
  },
  remove(id: string) {
    cart = cart.filter((c) => c.food.id !== id);
    emit();
  },
  setQty(id: string, qty: number) {
    if (qty <= 0) return cartStore.remove(id);
    cart = cart.map((c) => (c.food.id === id ? { ...c, qty } : c));
    emit();
  },
  clear() {
    cart = [];
    emit();
  },
};

export function useCart() {
  return useSyncExternalStore(
    cartStore.subscribe,
    cartStore.get,
    cartStore.get,
  );
}