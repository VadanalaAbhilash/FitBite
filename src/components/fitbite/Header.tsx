import { Link } from "@tanstack/react-router";
import { Leaf, ShoppingBag, Menu, X, User } from "lucide-react";
import { useState, useEffect } from "react";
import { useCart } from "@/lib/cart-store";

const nav = [
  { to: "/",                label: "Home"      },
  { to: "/menu",            label: "Menu"      },
  { to: "/dashboard",       label: "Dashboard" },
  { to: "/bmi-calculator",  label: "BMI"       },
  { to: "/fitness-tracker", label: "Fitness"   },
  { to: "/rewards",         label: "Rewards"   },
  { to: "/analytics",       label: "Analytics" },
  { to: "/fitness-history", label: "History"   },
  { to: "/profile",         label: "Profile"   },
  { to: "/about",           label: "About"     },
] as const;

export function Header() {
  const cart     = useCart();
  const count    = cart.reduce((n, c) => n + c.qty, 0);
  const [open,     setOpen]     = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [initials, setInitials] = useState("");

  // FIX 1: Was checking undefined `isLoggedIn` variable instead of localStorage.
  //         Also had mismatched braces — the `if (isLoggedIn === "true")` block
  //         was opened but `if (raw)` was a separate dangling block inside it.
  useEffect(() => {
    try {
      const isLoggedIn = localStorage.getItem("isLoggedIn");

      if (isLoggedIn === "true") {
        setLoggedIn(true);

        const raw = localStorage.getItem("fitbiteUser");
        if (raw) {
          const user = JSON.parse(raw);
          if (user?.name) {
            setInitials(
              user.name
                .split(" ")
                .map((w: string) => w[0])
                .join("")
                .toUpperCase()
                .slice(0, 2)
            );
          }
        }
      } else {
        setLoggedIn(false);
      }
    } catch (error) {
      console.error("Header auth check failed:", error);
    }
  }, []);

  // FIX 2: Was only removing "fitbiteUser" but not "isLoggedIn",
  //         so Dashboard/Login still saw the user as logged in.
  //         Added redirect to /login after logout.
  function handleLogout() {
    localStorage.removeItem("fitbiteUser");
    localStorage.removeItem("isLoggedIn");
    setLoggedIn(false);
    setInitials("");
    setOpen(false);
    window.location.href = "/login";
  }

  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6">

        {/* ── Logo ── */}
        <Link to="/" className="flex shrink-0 items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-xl gradient-leaf shadow-soft">
            <Leaf className="h-5 w-5 text-primary-foreground" />
          </span>
          <span className="font-display text-xl font-bold tracking-tight">
            Fit<span className="text-primary">Bite</span>
          </span>
        </Link>

        {/* ── Desktop nav ── */}
        <nav className="hidden items-center gap-0.5 md:flex">
          {nav.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className="rounded-full px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              activeProps={{
                className:
                  "rounded-full px-3 py-2 text-sm font-semibold bg-accent text-accent-foreground",
              }}
              activeOptions={{ exact: n.to === "/" }}
            >
              {n.label}
            </Link>
          ))}
        </nav>

        {/* ── Right actions ── */}
        <div className="flex items-center gap-2">

          {/* Cart */}
          <Link
            to="/cart"
            className="relative grid h-10 w-10 place-items-center rounded-full bg-card shadow-soft transition-transform hover:scale-105"
            aria-label="Cart"
          >
            <ShoppingBag className="h-5 w-5" />
            {count > 0 && (
              <span className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-zest text-[11px] font-bold text-zest-foreground">
                {count}
              </span>
            )}
          </Link>

          {loggedIn ? (
            <Link
              to="/profile"
              className="hidden h-10 w-10 place-items-center rounded-full gradient-leaf text-primary-foreground shadow-soft transition-transform hover:scale-105 sm:grid"
              aria-label="Profile"
              title="My profile"
            >
              {initials ? (
                <span className="font-display text-xs font-bold">{initials}</span>
              ) : (
                <User className="h-5 w-5" />
              )}
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="hidden rounded-full px-4 py-2 text-sm font-medium text-foreground hover:bg-accent sm:inline-flex"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="hidden rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-soft transition-transform hover:scale-[1.02] sm:inline-flex"
              >
                Get started
              </Link>
            </>
          )}

          {/* Mobile hamburger */}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="grid h-10 w-10 place-items-center rounded-full bg-card md:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* ── Mobile drawer ── */}
      {open && (
        <div className="border-t border-border/60 bg-background md:hidden">
          <div className="mx-auto flex max-w-7xl flex-col p-4">

            {nav.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-3 text-base font-medium hover:bg-accent"
                activeProps={{
                  className:
                    "rounded-lg px-3 py-3 text-base font-semibold bg-accent text-accent-foreground",
                }}
                activeOptions={{ exact: n.to === "/" }}
              >
                {n.label}
              </Link>
            ))}

            <div className="mt-3 border-t border-border pt-3 flex gap-2">
              {loggedIn ? (
                <>
                  <Link
                    to="/profile"
                    onClick={() => setOpen(false)}
                    className="flex-1 rounded-full border border-border px-4 py-2 text-center text-sm font-medium"
                  >
                    My Profile
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="flex-1 rounded-full bg-destructive px-4 py-2 text-center text-sm font-semibold text-destructive-foreground"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setOpen(false)}
                    className="flex-1 rounded-full border border-border px-4 py-2 text-center text-sm font-medium"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setOpen(false)}
                    className="flex-1 rounded-full bg-primary px-4 py-2 text-center text-sm font-semibold text-primary-foreground"
                  >
                    Sign up
                  </Link>
                </>
              )}
            </div>

          </div>
        </div>
      )}
    </header>
  );
}