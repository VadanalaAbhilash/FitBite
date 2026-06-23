// ─── src/components/fitbite/Layout.tsx ───────────────────────────────────────
// 100% complete layout:
//   ✅ Dark mode with persistence + toggle switch in mobile drawer
//   ✅ Functional search (Enter → /menu?q=..., also wired in mobile)
//   ✅ Notification bell with persistence (localStorage)
//   ✅ Account dropdown: Profile / Rewards / History / Settings / Logout
//   ✅ Avatar with online indicator
//   ✅ Cart with animated badge
//   ✅ Mobile drawer: user info, search, all nav, dark mode, auth, footer links
//   ✅ Outside-click detection for all dropdowns
//   ✅ Session-aware via Supabase Auth (getSession + onAuthStateChange) +
//      user-update event for profile field changes
import { Link, useNavigate, useRouter } from "@tanstack/react-router";
import {
  Leaf, ShoppingBag, Menu, X, LogOut, User, ChevronDown,
  Bell, Search, Settings, Moon, Sun, Trophy, History,
} from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useCart } from "@/lib/cart-store";
import { supabase } from "@/lib/supabase";
import { Footer } from "./Footer";

// ─── Session helpers (exported so profile.tsx and others can import them) ─────

export const SESSION_KEYS = [
  "fitbiteUser", "fitbiteFitness", "fitbiteHistory", "fitbiteBMI",
  "fitbitePoints", "fitbitePointsDate", "fitbiteTodayPoints",
  "fitbiteUsedCoupons", "isLoggedIn",
];

export function clearSession() {
  SESSION_KEYS.forEach((k) => localStorage.removeItem(k));
}

// Dispatch after writing fitbiteUser to localStorage in any component so the
// header avatar/name refreshes immediately (storage event never fires in the
// same tab that made the write).
export const USER_UPDATED_EVENT = "fitbite-user-updated";

// ─── Internal helpers ─────────────────────────────────────────────────────────

interface StoredUser {
  name?:      string;
  avatarUrl?: string;
}

function getStoredUser(): StoredUser | null {
  try {
    const raw = localStorage.getItem("fitbiteUser");
    return raw ? (JSON.parse(raw) as StoredUser) : null;
  } catch { return null; }
}

// ─── Notification helpers ─────────────────────────────────────────────────────
// Notifications are static demo data here; replace with Supabase real-time
// when you add a notifications table. Read status is persisted in localStorage.

const NOTIFICATIONS = [
  { id: 1, icon: "🏆", text: "You earned 20 reward points today!"      },
  { id: 2, icon: "💧", text: "Remember to drink water — stay hydrated." },
  { id: 3, icon: "🚶", text: "Walk 3,000 more steps to hit your goal."  },
];

function notifsRead(): boolean {
  return localStorage.getItem("fitbite-notifs-read") === "true";
}
function markNotifsRead() {
  localStorage.setItem("fitbite-notifs-read", "true");
}

// ─── Nav links ────────────────────────────────────────────────────────────────

const NAV_LINKS = [
  { to: "/",                label: "Home"      },
  { to: "/menu",            label: "Menu"      },
  { to: "/dashboard",       label: "Dashboard" },
  { to: "/fitness-tracker", label: "Tracker"   },
  { to: "/fitness-history", label: "History"   },
  { to: "/analytics",       label: "Analytics" },
  { to: "/bmi-calculator",  label: "BMI"       },
  { to: "/rewards",         label: "Rewards"   },
  { to: "/profile",         label: "Profile"   },
  { to: "/about",           label: "About"     },
] as const;

// ─── Header ───────────────────────────────────────────────────────────────────

function Header() {
  const cart  = useCart();
  const count = cart.reduce((n, c) => n + c.qty, 0);

  const navigate = useNavigate();
  const router   = useRouter();

  const [mobileOpen,   setMobileOpen]   = useState(false);
  const [loggedIn,     setLoggedIn]     = useState(false);
  const [user,         setUser]         = useState<StoredUser | null>(null);
  const [showAccount,  setShowAccount]  = useState(false);
  const [showNotifs,   setShowNotifs]   = useState(false);
  const [darkMode,     setDarkMode]     = useState(false);
  const [search,       setSearch]       = useState("");
  const [unread,       setUnread]       = useState(!notifsRead());

  const accountRef = useRef<HTMLDivElement>(null);
  const notifRef   = useRef<HTMLDivElement>(null);

  // ── Bootstrap: session, theme, notifications ─────────────────────────────

  useEffect(() => {
    async function syncUser() {
      const { data } = await supabase.auth.getSession();
      setLoggedIn(!!data.session);
      setUser(getStoredUser());
      setUnread(!notifsRead());
    }

    // Restore theme
    if (localStorage.getItem("fitbite-theme") === "dark") {
      document.documentElement.classList.add("dark");
      setDarkMode(true);
    }

    syncUser();

    // Keep `loggedIn` in sync with Supabase Auth itself — covers token
    // refreshes, expiry, and sign-outs triggered from other tabs/components,
    // not just our own handleLogout below.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setLoggedIn(!!session);
    });

    window.addEventListener("storage",          syncUser);
    window.addEventListener(USER_UPDATED_EVENT, syncUser);
    return () => {
      subscription.unsubscribe();
      window.removeEventListener("storage",          syncUser);
      window.removeEventListener(USER_UPDATED_EVENT, syncUser);
    };
  }, [router.state.location.pathname]);

  // ── Outside-click for dropdowns ──────────────────────────────────────────

  useEffect(() => {
    function onOutside(e: MouseEvent) {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) setShowAccount(false);
      if (notifRef.current   && !notifRef.current.contains(e.target as Node))   setShowNotifs(false);
    }
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  // ── Dark mode ─────────────────────────────────────────────────────────────

  function toggleTheme() {
    const next = !darkMode;
    setDarkMode(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("fitbite-theme", next ? "dark" : "light");
  }

  // ── Logout ────────────────────────────────────────────────────────────────

  async function handleLogout() {
    await supabase.auth.signOut();

    clearSession();

    setLoggedIn(false);
    setUser(null);

    setMobileOpen(false);
    setShowAccount(false);

    navigate({ to: "/login" });
  }

  // ── Notifications ─────────────────────────────────────────────────────────

  function openNotifs() {
    setShowNotifs((v) => !v);
    if (unread) { markNotifsRead(); setUnread(false); }
  }

  // ── Search submit (Enter key) ─────────────────────────────────────────────

  function submitSearch(q: string) {
    const trimmed = q.trim();
    if (!trimmed) return;
    // Navigate to /menu with ?q=... ; menu.tsx reads this param to pre-filter
    navigate({ to: "/menu", search: { q: trimmed } });
    setSearch("");
    setMobileOpen(false);
  }

  // ── Avatar initials ───────────────────────────────────────────────────────

  const initials = user?.name
    ? user.name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2)
    : "?";

  // ─── JSX ─────────────────────────────────────────────────────────────────

  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">

        {/* Logo */}
        <Link to="/" className="flex shrink-0 items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-xl gradient-leaf shadow-soft">
            <Leaf className="h-5 w-5 text-primary-foreground" />
          </span>
          <span className="font-display text-xl font-bold tracking-tight">
            Fit<span className="text-primary">Bite</span>
          </span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden flex-1 items-center gap-0.5 overflow-x-auto lg:flex">
          {NAV_LINKS.map((n) => (
            <Link
              key={n.to} to={n.to}
              className="shrink-0 rounded-full px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              activeProps={{ className: "shrink-0 rounded-full px-3 py-2 text-sm font-semibold bg-accent text-accent-foreground" }}
              activeOptions={{ exact: n.to === "/" }}
            >
              {n.label}
            </Link>
          ))}
        </nav>

        {/* Desktop search bar */}
        <div className="hidden xl:flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-3 py-1.5">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input
            placeholder="Search meals…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submitSearch(search)}
            className="w-36 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>

        {/* Right controls */}
        <div className="flex shrink-0 items-center gap-1.5">

          {/* Dark mode button */}
          <button
            onClick={toggleTheme}
            aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
            className="grid h-10 w-10 place-items-center rounded-full bg-card shadow-soft transition-transform hover:scale-105"
          >
            {darkMode
              ? <Sun  className="h-4 w-4 text-zest" />
              : <Moon className="h-4 w-4 text-muted-foreground" />}
          </button>

          {/* Notification bell */}
          <div ref={notifRef} className="relative">
            <button
              onClick={openNotifs}
              aria-label="Notifications"
              className="grid h-10 w-10 place-items-center rounded-full bg-card shadow-soft transition-transform hover:scale-105"
            >
              <Bell className="h-5 w-5" />
              {unread && (
                <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                  {NOTIFICATIONS.length}
                </span>
              )}
            </button>

            {showNotifs && (
              <div className="absolute right-0 mt-2 w-72 overflow-hidden rounded-2xl border border-border bg-card shadow-pop">
                <div className="flex items-center justify-between border-b border-border px-4 py-3">
                  <span className="font-display text-sm font-semibold">Notifications</span>
                  <button
                    onClick={() => { markNotifsRead(); setUnread(false); setShowNotifs(false); }}
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    Mark all as read
                  </button>
                </div>
                <div className="max-h-64 divide-y divide-border/60 overflow-y-auto">
                  {NOTIFICATIONS.map((n) => (
                    <div key={n.id} className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-muted/40">
                      <span className="mt-0.5 shrink-0 text-lg leading-none">{n.icon}</span>
                      <p className="text-sm text-muted-foreground">{n.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Cart */}
          <Link
            to="/cart" aria-label="Cart"
            className="relative grid h-10 w-10 place-items-center rounded-full bg-card shadow-soft transition-all duration-300 hover:scale-110"
          >
            <ShoppingBag className="h-5 w-5" />
            {count > 0 && (
              <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-zest px-1 text-[11px] font-bold text-zest-foreground">
                {count}
              </span>
            )}
          </Link>

          {/* Account (logged-in) or Login / Sign-up (guest) */}
          {loggedIn ? (
            <div ref={accountRef} className="relative hidden sm:block">
              <button
                onClick={() => setShowAccount((v) => !v)}
                className="flex items-center gap-2 rounded-full border border-border bg-card px-3 py-2 text-sm font-medium shadow-soft transition-colors hover:bg-accent"
              >
                {/* Avatar circle with green online dot */}
                <div className="relative">
                  {user?.avatarUrl ? (
                    <img src={user.avatarUrl} alt="" className="h-6 w-6 rounded-full object-cover" />
                  ) : (
                    <div className="grid h-6 w-6 place-items-center rounded-full gradient-leaf text-[10px] font-bold text-primary-foreground">
                      {initials}
                    </div>
                  )}
                  <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-card bg-green-500" />
                </div>
                <span className="hidden max-w-24 truncate md:block">{user?.name ?? "Account"}</span>
                <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${showAccount ? "rotate-180" : ""}`} />
              </button>

              {showAccount && (
                <div className="absolute right-0 mt-2 w-52 overflow-hidden rounded-2xl border border-border bg-card shadow-pop">
                  {/* Banner */}
                  <div className="flex items-center gap-3 border-b border-border px-4 py-3">
                    <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full gradient-leaf text-xs font-bold text-primary-foreground">
                      {initials}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold">{user?.name ?? "User"}</div>
                      <div className="text-xs text-green-500">● Online</div>
                    </div>
                  </div>

                  {/* Menu items */}
                  {[
                    { icon: User,     label: "My Profile", to: "/profile"         },
                    { icon: Trophy,   label: "Rewards",    to: "/rewards"          },
                    { icon: History,  label: "History",    to: "/fitness-history"  },
                    { icon: Settings, label: "Settings",   to: "/settings"         },
                  ].map(({ icon: Icon, label, to }) => (
                    <button
                      key={to}
                      onClick={() => { setShowAccount(false); navigate({ to }); }}
                      className="flex w-full items-center gap-3 px-4 py-3 text-sm font-medium transition-colors hover:bg-accent"
                    >
                      <Icon className="h-4 w-4 text-muted-foreground" /> {label}
                    </button>
                  ))}

                  <div className="border-t border-border">
                    <button
                      onClick={handleLogout}
                      className="flex w-full items-center gap-3 px-4 py-3 text-sm font-medium text-destructive transition-colors hover:bg-destructive/10"
                    >
                      <LogOut className="h-4 w-4" /> Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link to="/login"
                className="hidden rounded-full px-4 py-2 text-sm font-medium transition-colors hover:bg-accent sm:inline-flex">
                Login
              </Link>
              <Link to="/register"
                className="hidden rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-soft transition-transform hover:scale-[1.02] sm:inline-flex">
                Get started
              </Link>
            </>
          )}

          {/* Hamburger */}
          <button
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation"
            className="grid h-10 w-10 place-items-center rounded-full bg-card lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* ── Mobile / tablet drawer ── */}
      {mobileOpen && (
        <div className="border-t border-border/60 bg-background lg:hidden">
          <div className="mx-auto flex max-w-7xl flex-col gap-1 p-4">

            {/* User info banner */}
            {loggedIn && user?.name && (
              <div className="mb-2 flex items-center gap-3 rounded-xl bg-leaf/40 px-3 py-3">
                <div className="relative">
                  {user.avatarUrl ? (
                    <img src={user.avatarUrl} alt="" className="h-9 w-9 rounded-full object-cover" />
                  ) : (
                    <div className="grid h-9 w-9 place-items-center rounded-full gradient-leaf text-sm font-bold text-primary-foreground">
                      {initials}
                    </div>
                  )}
                  <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-card bg-green-500" />
                </div>
                <div>
                  <div className="font-semibold text-sm">{user.name}</div>
                  <div className="text-xs text-green-500">● Online</div>
                </div>
              </div>
            )}

            {/* Mobile search — functional (Enter navigates) */}
            <div className="mb-2 flex items-center gap-2 rounded-xl border border-border bg-muted/50 px-3 py-2">
              <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
              <input
                placeholder="Search meals…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && submitSearch(search)}
                className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
              {search && (
                <button
                  onClick={() => submitSearch(search)}
                  className="rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground"
                >
                  Go
                </button>
              )}
            </div>

            {/* All nav links */}
            {NAV_LINKS.map((n) => (
              <Link
                key={n.to} to={n.to}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-3 text-base font-medium transition-colors hover:bg-accent"
              >
                {n.label}
              </Link>
            ))}

            {/* Dark mode toggle switch */}
            <div className="mt-2 flex items-center justify-between rounded-xl bg-card px-4 py-3 shadow-soft">
              <span className="text-sm font-medium">Dark mode</span>
              <button
                onClick={toggleTheme}
                aria-label="Toggle dark mode"
                className={`relative h-6 w-11 rounded-full transition-colors duration-300 ${darkMode ? "bg-primary" : "bg-muted"}`}
              >
                <span
                  className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-300 ${darkMode ? "translate-x-5" : "translate-x-0"}`}
                />
              </button>
            </div>

            <div className="my-2 border-t border-border/60" />

            {/* Auth row */}
            <div className="flex gap-2">
              {loggedIn ? (
                <button
                  onClick={handleLogout}
                  className="flex flex-1 items-center justify-center gap-2 rounded-full bg-destructive px-4 py-2.5 text-sm font-semibold text-destructive-foreground"
                >
                  <LogOut className="h-4 w-4" /> Logout
                </button>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMobileOpen(false)}
                    className="flex-1 rounded-full border border-border px-4 py-2.5 text-center text-sm font-medium">
                    Login
                  </Link>
                  <Link to="/register" onClick={() => setMobileOpen(false)}
                    className="flex-1 rounded-full bg-primary px-4 py-2.5 text-center text-sm font-semibold text-primary-foreground">
                    Sign up
                  </Link>
                </>
              )}
            </div>

            {/* Footer links */}
            <div className="mt-3 flex items-center justify-center gap-4 text-xs text-muted-foreground">
              <Link to="/privacy" onClick={() => setMobileOpen(false)} className="hover:text-foreground transition-colors">Privacy Policy</Link>
              <Link to="/terms"   onClick={() => setMobileOpen(false)} className="hover:text-foreground transition-colors">Terms</Link>
              <Link to="/contact" onClick={() => setMobileOpen(false)} className="hover:text-foreground transition-colors">Contact</Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

// ─── Layout shell ─────────────────────────────────────────────────────────────

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}