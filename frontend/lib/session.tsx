import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { UserResponse } from "./api";

export interface SessionUser extends UserResponse {}

interface SessionContextValue {
  user: SessionUser | null;
  setUser: (u: SessionUser | null) => void;
}

const SessionContext = createContext<SessionContextValue | undefined>(
  undefined,
);

export function UserSessionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<SessionUser | null>(null);

  // Restore from localStorage once on mount
  useEffect(() => {
    try {
      const raw =
        typeof window !== "undefined"
          ? window.localStorage.getItem("currentUser")
          : null;
      if (raw) {
        const parsed = JSON.parse(raw) as SessionUser;
        setUser(parsed);
      }
    } catch {}
  }, []);

  useEffect(() => {
    try {
      if (typeof window !== "undefined") {
        if (user)
          window.localStorage.setItem("currentUser", JSON.stringify(user));
        else window.localStorage.removeItem("currentUser");
      }
    } catch {}
  }, [user]);

  const value = useMemo(() => ({ user, setUser }), [user]);
  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}

export function useUserSession() {
  const ctx = useContext(SessionContext);
  if (!ctx)
    throw new Error("useUserSession must be used within UserSessionProvider");
  return ctx;
}
