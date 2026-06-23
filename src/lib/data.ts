import salad from "@/assets/food-salad.jpg";
import protein from "@/assets/food-protein.jpg";
import smoothie from "@/assets/food-smoothie.jpg";
import breakfast from "@/assets/food-breakfast.jpg";
import avotoast from "@/assets/food-avotoast.jpg";
import juice from "@/assets/food-juice.jpg";

export type Category =
  | "Salads"
  | "Protein Bowls"
  | "Smoothies"
  | "Low-Calorie"
  | "Keto"
  | "Vegan"
  | "High Protein"
  | "Snacks"
  | "Juices"
  | "Breakfast";

export const categories: Category[] = [
  "Salads",
  "Protein Bowls",
  "Smoothies",
  "Low-Calorie",
  "Keto",
  "Vegan",
  "High Protein",
  "Snacks",
  "Juices",
  "Breakfast",
];

export type Food = {
  id: string;
  name: string;
  category: Category;
  price: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  rating: number;
  image: string;
  tagline: string;
  ingredients: string[];
  benefits: string[];
  tags: ("Weight Loss" | "Muscle Building" | "Diabetic" | "High Protein" | "Maintain")[];
};

export const foods: Food[] = [
  {
    id: "kale-power",
    name: "Kale Power Salad",
    category: "Salads",
    price: 249,
    calories: 320,
    protein: 14,
    carbs: 28,
    fat: 12,
    rating: 4.8,
    image: salad,
    tagline: "Crisp kale, chickpeas & avocado",
    ingredients: ["Kale", "Chickpeas", "Avocado", "Cherry tomatoes", "Lemon"],
    benefits: ["High fiber", "Plant protein", "Antioxidant rich"],
    tags: ["Weight Loss", "Maintain", "Diabetic"],
  },
  {
    id: "grilled-protein",
    name: "Grilled Chicken Quinoa Bowl",
    category: "Protein Bowls",
    price: 349,
    calories: 540,
    protein: 42,
    carbs: 48,
    fat: 14,
    rating: 4.9,
    image: protein,
    tagline: "Lean chicken, quinoa & roasted veg",
    ingredients: ["Chicken breast", "Quinoa", "Sweet potato", "Broccoli"],
    benefits: ["High protein", "Slow carbs", "Post-workout fuel"],
    tags: ["Muscle Building", "High Protein"],
  },
  {
    id: "green-glow",
    name: "Green Glow Smoothie",
    category: "Smoothies",
    price: 179,
    calories: 220,
    protein: 8,
    carbs: 32,
    fat: 4,
    rating: 4.7,
    image: smoothie,
    tagline: "Spinach, banana, chia & mint",
    ingredients: ["Spinach", "Banana", "Chia seeds", "Almond milk"],
    benefits: ["Energy boost", "Iron rich", "Hydrating"],
    tags: ["Weight Loss", "Maintain"],
  },
  {
    id: "berry-oats",
    name: "Berry Almond Overnight Oats",
    category: "Breakfast",
    price: 199,
    calories: 380,
    protein: 14,
    carbs: 52,
    fat: 10,
    rating: 4.6,
    image: breakfast,
    tagline: "Oats, berries & toasted almonds",
    ingredients: ["Oats", "Berries", "Banana", "Almonds", "Honey"],
    benefits: ["Sustained energy", "Heart healthy", "Fiber rich"],
    tags: ["Maintain", "Weight Loss"],
  },
  {
    id: "avo-toast",
    name: "Smashed Avocado Toast",
    category: "Breakfast",
    price: 229,
    calories: 420,
    protein: 18,
    carbs: 36,
    fat: 22,
    rating: 4.8,
    image: avotoast,
    tagline: "Sourdough, avocado & poached egg",
    ingredients: ["Sourdough", "Avocado", "Egg", "Microgreens", "Chili"],
    benefits: ["Healthy fats", "Complete protein"],
    tags: ["Maintain", "Muscle Building"],
  },
  {
    id: "citrus-juice",
    name: "Cold-Pressed Citrus Trio",
    category: "Juices",
    price: 149,
    calories: 140,
    protein: 2,
    carbs: 30,
    fat: 0,
    rating: 4.5,
    image: juice,
    tagline: "Orange, ginger & celery",
    ingredients: ["Orange", "Ginger", "Celery", "Apple"],
    benefits: ["Immunity", "Detox", "Vitamin C"],
    tags: ["Weight Loss", "Diabetic"],
  },
];

export const badges = [
  { id: "starter", name: "Healthy Starter", desc: "First healthy order", icon: "Sparkles", unlocked: true },
  { id: "hydration", name: "Hydration Hero", desc: "7 days hitting water goals", icon: "Droplets", unlocked: true },
  { id: "protein", name: "Protein Master", desc: "30 protein meals", icon: "Beef", unlocked: false },
  { id: "champion", name: "Fitness Champion", desc: "30-day workout streak", icon: "Trophy", unlocked: false },
];

export const coupons = [
  { code: "STEP5K", desc: "5,000 steps unlocked — 5% off", value: 5, unlocked: true },
  { code: "STEP10K", desc: "10,000 steps — 15% off", value: 15, unlocked: true },
  { code: "STREAK7", desc: "7-day workout streak — free smoothie", value: 0, unlocked: false },
  { code: "GOAL30", desc: "Hit calorie goal 30 days — 25% off", value: 25, unlocked: false },
];