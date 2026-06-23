# FitBite v1 — Healthy Food Ordering with Fitness Rewards

## Overview
Build a modern multi-page web app with a fresh green/cream/orange palette, lifestyle typography (Outfit headings + Figtree body), and healthy food/fitness theme. Frontend-only with mock data. TanStack Start with file-based routing.

## Pages & Routes
1. `/` — Landing page (hero, features, how it works, testimonials)
2. `/menu` — Healthy food menu with categories, filters, AI recommendations
3. `/dashboard` — Fitness dashboard (steps, calories, water, BMI, rewards)
4. `/bmi-calculator` — BMI calculator with health suggestions
5. `/cart` — Cart with coupon application
6. `/login` & `/register` — Auth pages (UI only, mock auth)
7. `/rewards` — Fitness rewards, badges, coupons
8. `/about` — About FitBite

## Design System
- Palette: Fresh Green & Cream (`#f7f5ee` bg, `#2f7d3a` primary green, `#f59e2c` orange accent)
- Typography: Outfit headings, Figtree body
- Cards with subtle shadows, rounded corners
- Green gradient accents, progress bars
- Fitness icons, food imagery

## Key Components
- `Header` — Navigation with cart count, auth links
- `Footer` — Minimal footer
- `FoodCard` — Menu item with nutrition info, rating
- `DashboardCard` — Stats card with icon + value
- `ProgressBar` — Animated progress bars
- `Badge` — Gamification badges
- `BmiCalculator` — Interactive BMI calculator
- `CartDrawer` — Slide-out cart
- `AiRecommendationBanner` — Smart meal suggestions UI

## Generated Images
- Hero image: fresh healthy meal spread
- Food category images (4-5)
- Dashboard hero background

## Technical
- TanStack Router file-based routes
- Tailwind CSS v4 with custom design tokens in `styles.css`
- Framer Motion for smooth animations (install via bun)
- Lucide icons for fitness/food icons
- Mock data in `src/lib/data.ts`