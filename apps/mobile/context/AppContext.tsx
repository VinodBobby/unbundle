import { createContext, useContext, useState, useCallback, useMemo } from "react";
import type { ReactNode } from "react";
import { UnbundleClient } from "@unbundle/api-client";
import type { DogProfile } from "@unbundle/domain";

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

interface AuthState {
  token: string;
  userId: string;
}

interface AppContextValue {
  client: UnbundleClient;
  auth: AuthState | null;
  selectedDog: DogProfile | null;
  setAuth: (auth: AuthState | null) => void;
  setSelectedDog: (dog: DogProfile | null) => void;
  isAuthenticated: boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [auth, setAuthState] = useState<AuthState | null>(null);
  const [selectedDog, setSelectedDog] = useState<DogProfile | null>(null);

  const client = useMemo(() => {
    const c = new UnbundleClient(API_BASE_URL);
    if (auth?.token) {
      c.setToken(auth.token);
    }
    return c;
  }, [auth?.token]);

  const setAuth = useCallback((newAuth: AuthState | null) => {
    setAuthState(newAuth);
    if (!newAuth) {
      setSelectedDog(null);
    }
  }, []);

  const value: AppContextValue = {
    client,
    auth,
    selectedDog,
    setAuth,
    setSelectedDog,
    isAuthenticated: auth !== null,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used within AppProvider");
  }
  return ctx;
}
