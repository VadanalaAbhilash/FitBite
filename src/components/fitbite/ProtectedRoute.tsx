// ─── src/components/fitbite/ProtectedRoute.tsx ───────────────────────────────
// Redirects unauthenticated users to /login.
// Uses localStorage because there is no Supabase Auth session in this project.
import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();

  useEffect(() => {
    if (localStorage.getItem("isLoggedIn") !== "true") {
      navigate({ to: "/login" });
    }
  }, [navigate]);

  if (localStorage.getItem("isLoggedIn") !== "true") return null;
  return <>{children}</>;
}