/* File Location: shivanyams/src/components/portal/context/PortalAuthContext.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 73e6818f3dbf916f0b5ecd3301c6df771fa88a6d
 * Both repositories are read-only references.
 */
"use client";

/*
 * Reference Repositories:
 * shivanya-sdk v1.0.0 (branch sdk-v2)
 * shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: e449bbc50dcf4b464c2ae1f7aa23890e4bc9da1d
 * Both repositories are read-only references.
 */
// Cleanup Status: Clean
// Cleanup Info: Audited portal authentication modal lifecycle and memoized provider value to avoid needless context updates; retained deferred post-login action behavior. SDK AuthModal/useAuth reused; no CSS required.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import dynamic from "next/dynamic";
import { useAuth } from "shivanya-auth";

// Account UI is not needed for an anonymous public page until requested.
const AuthModal = dynamic(() => import("shivanya-auth").then(module => module.AuthModal), { ssr: false });

type PortalAuthContextValue = {
  openLogin: (afterLogin?: () => void) => void;
  openRegister: () => void;
};

const PortalAuthContext = createContext<PortalAuthContextValue | null>(null);

export function PortalAuthProvider({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const [authView, setAuthView] = useState<"login" | "register" | null>(null);
  const [authModalRequested, setAuthModalRequested] = useState(false);
  const pendingAction = useRef<(() => void) | null>(null);
  const previousUser = useRef<string | null>(null);

  useEffect(() => {
    const currentUser = user ? String(user.id ?? "authenticated") : null;
    if (!loading && currentUser && !previousUser.current && pendingAction.current) {
      const action = pendingAction.current;
      pendingAction.current = null;
      setAuthView(null);
      action();
    }
    if (!loading) previousUser.current = currentUser;
  }, [user, loading]);

  const openLogin = useCallback((afterLogin?: () => void) => {
    pendingAction.current = afterLogin ?? null;
    setAuthModalRequested(true);
    setAuthView("login");
  }, []);

  const openRegister = useCallback(() => {
    pendingAction.current = null;
    setAuthModalRequested(true);
    setAuthView("register");
  }, []);

  const value = useMemo(
    () => ({ openLogin, openRegister }),
    [openLogin, openRegister],
  );

  return (
    <PortalAuthContext.Provider value={value}>
      {children}
      {authModalRequested && (
        <AuthModal
          open={authView !== null}
          initialView={authView ?? "login"}
          features={["login", "register", "forgot", "reset", "verify", "google"]}
          onAuthenticated={() => setAuthView(null)}
          onClose={() => setAuthView(null)}
        />
      )}
    </PortalAuthContext.Provider>
  );
}

export function usePortalAuth() {
  const context = useContext(PortalAuthContext);
  if (!context) {
    throw new Error("usePortalAuth must be used inside PortalAuthProvider.");
  }
  return context;
}
