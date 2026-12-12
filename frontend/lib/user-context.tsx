"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

import { fetchDemoUsers } from "@/features/users/api";
import type { UserResponse } from "@/features/users/schemas";
import { setActiveUserId } from "@/lib/api-client";

const STORAGE_KEY = "stayly_active_user_id";

interface UserContextValue {
  users: UserResponse[];
  currentUser: UserResponse | null;
  isLoading: boolean;
  switchUser: (userId: number) => void;
}

const UserContext = createContext<UserContextValue | null>(null);

export function UserProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [currentUser, setCurrentUser] = useState<UserResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadUsers() {
      try {
        const list = await fetchDemoUsers();
        if (!active) return;
        setUsers(list);

        const storedRaw = window.localStorage.getItem(STORAGE_KEY);
        const storedId = storedRaw ? Number(storedRaw) : null;
        const matched =
          (storedId ? list.find((u) => u.id === storedId) : undefined) ??
          list.find((u) => u.role === "guest") ??
          list[0] ??
          null;

        if (matched) {
          setActiveUserId(matched.id);
          setCurrentUser(matched);
        }
      } catch {
        // Leave currentUser null if backend is unavailable during initial load.
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadUsers();
    return () => {
      active = false;
    };
  }, []);

  const switchUser = useCallback(
    (userId: number) => {
      const next = users.find((u) => u.id === userId);
      if (!next) return;
      setActiveUserId(next.id);
      setCurrentUser(next);
      window.localStorage.setItem(STORAGE_KEY, String(next.id));
    },
    [users],
  );

  return (
    <UserContext.Provider value={{ users, currentUser, isLoading, switchUser }}>
      {children}
    </UserContext.Provider>
  );
}

export function useCurrentUser(): UserContextValue {
  const ctx = useContext(UserContext);
  if (!ctx) {
    throw new Error("useCurrentUser must be used within UserProvider");
  }
  return ctx;
}
