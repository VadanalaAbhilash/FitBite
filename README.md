# FitBite — Healthy Online Food Ordering with Fitness-Based Discounts

A modern React + TanStack Start web app for healthy food ordering, calorie
tracking, BMI calculation, and fitness-based reward coupons.

## Run with one command

```bash
bun install && bun run dev
```

Then open http://localhost:8080

> Don't have Bun? Install it once: `curl -fsSL https://bun.sh/install | bash`
> (or use `npm install && npm run dev` as a fallback).

## Tech stack

- **Frontend**: React 19, TanStack Start (Router + SSR), Vite 7
- **Styling**: Tailwind CSS v4, custom design tokens (Fresh Green & Cream)
- **Animation**: Framer Motion
- **Icons**: Lucide React
- **State**: `useSyncExternalStore` cart store
- **Backend / Database**: Not enabled in this build. This v1 ships as a
  frontend-only app with mock data in `src/lib/data.ts`. To add a real
  database, authentication, and server functions, enable **Lovable Cloud**
  inside the Lovable editor — it provisions Postgres, auth, storage, and
  edge functions automatically and wires the Supabase client at
  `src/integrations/supabase/`.

## Pages

- `/` — Landing page
- `/menu` — Browse meals, filter by category, AI recommendations
- `/dashboard` — Fitness stats (steps, calories, water, weekly activity)
- `/bmi-calculator` — Interactive BMI with health advice
- `/cart` — Cart with coupon support (`STEP5K`, `STEP10K`, `GOAL30`)
- `/rewards` — Badges, unlocked coupons, leaderboard
- `/login` · `/register` — Auth UI (mock)
- `/about` — About FitBite

## Project structure

```text
src/
  routes/              file-based routes (TanStack Router)
  components/fitbite/  app-specific components
  components/ui/       shadcn/ui primitives
  lib/                 cart store, mock data, utils
  assets/              food + hero images
  styles.css           design tokens & Tailwind v4 config
```

## Scripts

- `bun run dev` — start dev server (http://localhost:8080)
- `bun run build` — production build
- `bun run start` — run the production build

## Currency

All prices are in Indian Rupees (₹).
