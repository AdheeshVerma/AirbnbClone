"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

import { loginWithPassword, logoutSession } from "@/features/auth/api";
import type { LoginInput } from "@/features/auth/schemas";
import { fetchDemoUsers } from "@/features/users/api";
import type { UserResponse } from "@/features/users/schemas";
import { setActiveUserId } from "@/lib/api-client";

const STORAGE_KEY = "airbnb_clone_session_user_id";

export type AuthModalMode = "login" | "signup";
export type AuthRoleTab = "guest" | "host";

interface UserContextValue {
  users: UserResponse[];
  currentUser: UserResponse | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isAuthModalOpen: boolean;
  authModalMode: AuthModalMode;
  authModalRole: AuthRoleTab;
  openAuthModal: (mode?: AuthModalMode, role?: AuthRoleTab) => void;
  closeAuthModal: () => void;
  loginUser: (input: LoginInput) => Promise<UserResponse>;
  logoutUser: () => Promise<void>;
}

const UserContext = createContext<UserContextValue | null>(null);

export function UserProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [currentUser, setCurrentUser] = useState<UserResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>("login");
  const [authModalRole, setAuthModalRole] = useState<AuthRoleTab>("guest");

  useEffect(() => {
    let active = true;

    async function loadSession() {
      try {
        const list = await fetchDemoUsers();
        if (!active) return;
        setUsers(list);

        const storedRaw = window.localStorage.getItem(STORAGE_KEY);
        const storedId = storedRaw ? Number(storedRaw) : null;
        if (storedId) {
          const matched = list.find((u) => u.id === storedId) ?? null;
          if (matched) {
            setActiveUserId(matched.id);
            setCurrentUser(matched);
          } else {
            window.localStorage.removeItem(STORAGE_KEY);
            setActiveUserId(null);
          }
        } else {
          setActiveUserId(null);
        }
      } catch {
        setActiveUserId(null);
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadSession();
    return () => {
      active = false;
    };
  }, []);

  const openAuthModal = useCallback((mode: AuthModalMode = "login", role: AuthRoleTab = "guest") => {
    setAuthModalMode(mode);
    setAuthModalRole(role);
    setIsAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setIsAuthModalOpen(false);
  }, []);

  const loginUser = useCallback(async (input: LoginInput): Promise<UserResponse> => {
    const response = await loginWithPassword(input);
    setActiveUserId(response.user.id);
    setCurrentUser(response.user);
    window.localStorage.setItem(STORAGE_KEY, String(response.user.id));
    setIsAuthModalOpen(false);
    return response.user;
  }, []);

  const logoutUser = useCallback(async () => {
    try {
      await logoutSession();
    } catch {
      // Clear local mock session even if the backend is temporarily unreachable.
    }
    setActiveUserId(null);
    setCurrentUser(null);
    window.localStorage.removeItem(STORAGE_KEY);
  }, []);

  return (
    <UserContext.Provider
      value={{
        users,
        currentUser,
        isAuthenticated: currentUser !== null,
        isLoading,
        isAuthModalOpen,
        authModalMode,
        authModalRole,
        openAuthModal,
        closeAuthModal,
        loginUser,
        logoutUser,
      }}
    >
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
