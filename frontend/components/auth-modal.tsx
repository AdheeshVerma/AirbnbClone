"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Info, Loader2, X } from "lucide-react";

import { getUserFacingErrorMessage } from "@/lib/api-error";
import { useToast } from "@/lib/toast-context";
import { useCurrentUser, type AuthModalMode, type AuthRoleTab } from "@/lib/user-context";

const DEMO_ACCOUNTS: Array<{
  name: string;
  email: string;
  password: string;
  role: AuthRoleTab;
}> = [
  { name: "Maya Patel", email: "guest@example.com", password: "Guest@123", role: "guest" },
  { name: "Clara Bennett", email: "clara.host@example.com", password: "Host@123", role: "host" },
  { name: "Daniel Morales", email: "daniel.host@example.com", password: "Host@123", role: "host" },
];

function BeloLogo() {
  return (
    <svg
      viewBox="0 0 32 32"
      className="h-9 w-9 text-brand"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M16 1c2.008 0 3.463.963 4.751 3.269l.533 1.025c1.954 3.83 6.114 12.54 7.1 14.836l.145.353c.667 1.591.91 2.472.96 3.396l.01.415.001.228c0 4.062-2.877 6.478-6.357 6.478-2.224 0-4.556-1.258-6.709-3.386l-.257-.26-.172-.179h-.011l-.176.185c-2.044 2.1-4.267 3.42-6.414 3.615l-.28.019-.267.006C5.377 31 2.5 28.584 2.5 24.522l.005-.469c.026-.928.23-1.768.83-3.244l.216-.524c.966-2.298 6.083-12.989 7.707-16.034C12.537 1.963 13.992 1 16 1zm0 2c-1.239 0-2.053.539-2.987 2.21l-.523 1.008c-1.926 3.776-6.06 12.43-7.031 14.692l-.345.836c-.427 1.071-.573 1.655-.605 2.24l-.009.33v.206C4.5 27.395 6.411 29 8.857 29c1.773 0 3.87-1.236 5.831-3.354-2.295-2.938-3.855-6.45-3.855-8.91 0-2.913 1.933-5.386 5.178-5.42 3.223.034 5.156 2.507 5.156 5.42 0 2.456-1.555 5.96-3.855 8.907C19.277 27.766 21.37 29 23.142 29c2.447 0 4.358-1.605 4.358-4.478l-.004-.411c-.019-.672-.17-1.296-.714-2.62l-.248-.6c-1.065-2.478-5.806-12.502-7.405-15.628C18.053 3.539 17.24 3 16 3zm.01 10.316c-2.01.021-3.177 1.514-3.177 3.42 0 1.797 1.18 4.58 2.955 7.044l.21.287.174-.234c1.73-2.385 2.898-5.066 2.989-6.875l.006-.221c0-1.906-1.167-3.4-3.156-3.421h-.001z" />
    </svg>
  );
}

export function AuthModal() {
  const router = useRouter();
  const { isAuthModalOpen, authModalMode, authModalRole, closeAuthModal, loginUser } =
    useCurrentUser();
  const toast = useToast();

  const [mode, setMode] = useState<AuthModalMode>(authModalMode);
  const [role, setRole] = useState<AuthRoleTab>(authModalRole);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthModalOpen) {
      setMode(authModalMode);
      setRole(authModalRole);
      setError(null);
      const suggested = DEMO_ACCOUNTS.find((acct) => acct.role === authModalRole);
      setEmail(suggested?.email ?? "");
      setPassword(suggested?.password ?? "");
    }
  }, [isAuthModalOpen, authModalMode, authModalRole]);

  useEffect(() => {
    if (!isAuthModalOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeAuthModal();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isAuthModalOpen, closeAuthModal]);

  if (!isAuthModalOpen) return null;

  const handleRoleSwitch = (nextRole: AuthRoleTab) => {
    setRole(nextRole);
    setError(null);
    const suggested = DEMO_ACCOUNTS.find((acct) => acct.role === nextRole);
    if (suggested) {
      setEmail(suggested.email);
      setPassword(suggested.password);
    }
  };

  const handleLoginSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const user = await loginUser({
        email,
        password,
        expected_role: role,
      });
      toast.success(`Welcome back, ${user.name}!`);
      if (user.role === "host") {
        router.push("/host");
      }
    } catch (err) {
      setError(getUserFacingErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const filteredDemos = DEMO_ACCOUNTS.filter((acct) => acct.role === role);

  return (
    <div
      className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeAuthModal();
      }}
    >
      <div className="animate-modal-pop relative w-full max-w-[440px] overflow-hidden rounded-3xl bg-white p-7 shadow-2xl">
        <button
          type="button"
          onClick={closeAuthModal}
          aria-label="Close modal"
          className="absolute right-4 top-4 rounded-full p-2 text-ink transition hover:bg-surface-soft"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Centered Belo logo + heading matching screenshot */}
        <div className="flex flex-col items-center pt-2 text-center">
          <BeloLogo />
          <h2 id="auth-modal-title" className="mt-3 text-[22px] font-semibold text-ink">
            Log in or sign up
          </h2>
        </div>

        {/* Mode & Role switches */}
        <div className="mt-5 flex items-center justify-between gap-2">
          <div className="inline-flex rounded-full bg-surface-soft p-0.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`rounded-full px-3.5 py-1.5 transition ${
                mode === "login" ? "bg-white text-ink shadow-sm" : "text-ink-muted"
              }`}
            >
              Log in
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                setError(null);
              }}
              className={`rounded-full px-3.5 py-1.5 transition ${
                mode === "signup" ? "bg-white text-ink shadow-sm" : "text-ink-muted"
              }`}
            >
              Sign up
            </button>
          </div>

          <div className="inline-flex rounded-full border border-surface-border p-0.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => handleRoleSwitch("guest")}
              className={`rounded-full px-3 py-1 transition ${
                role === "guest" ? "bg-ink text-white" : "text-ink-muted hover:text-ink"
              }`}
            >
              Guest
            </button>
            <button
              type="button"
              onClick={() => handleRoleSwitch("host")}
              className={`rounded-full px-3 py-1 transition ${
                role === "host" ? "bg-ink text-white" : "text-ink-muted hover:text-ink"
              }`}
            >
              Host
            </button>
          </div>
        </div>

        {mode === "login" ? (
          <form onSubmit={handleLoginSubmit} className="mt-5 space-y-3.5">
            <div className="overflow-hidden rounded-xl border border-neutral-400 focus-within:border-ink focus-within:ring-1 focus-within:ring-ink">
              <label className="block border-b border-neutral-300 px-3.5 py-2.5">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  placeholder="Phone number or email"
                  className="w-full bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none"
                />
              </label>
              <label className="relative block px-3.5 py-2.5">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  placeholder="Password"
                  className="w-full bg-transparent pr-8 text-sm text-ink placeholder:text-ink-muted focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </label>
            </div>

            {error && (
              <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#E61E4D] via-[#E31C5F] to-[#D70466] px-4 py-3 text-sm font-semibold text-white transition hover:opacity-95 active:scale-[0.99] disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {submitting ? "Logging in..." : "Continue"}
            </button>

            {/* Social icon row matching screenshot */}
            <div className="py-1">
              <div className="flex items-center gap-3 text-xs text-ink-muted">
                <span className="h-px flex-1 bg-surface-border" />
                <span>or</span>
                <span className="h-px flex-1 bg-surface-border" />
              </div>
              <div className="mt-3 flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const demo = filteredDemos[0];
                    if (demo) {
                      setEmail(demo.email);
                      setPassword(demo.password);
                    }
                  }}
                  title="Demo autofill"
                  className="flex h-11 w-11 items-center justify-center rounded-lg border border-neutral-300 text-sm font-bold text-[#4285F4] transition hover:border-ink"
                >
                  G
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const demo = filteredDemos[0];
                    if (demo) {
                      setEmail(demo.email);
                      setPassword(demo.password);
                    }
                  }}
                  title="Demo autofill"
                  className="flex h-11 w-11 items-center justify-center rounded-lg border border-neutral-300 text-base text-ink transition hover:border-ink"
                >
                  
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-surface-border bg-surface-soft p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
                Demo {role} credentials (click to fill)
              </p>
              <div className="mt-1.5 space-y-1">
                {filteredDemos.map((acct) => (
                  <button
                    key={acct.email}
                    type="button"
                    onClick={() => {
                      setEmail(acct.email);
                      setPassword(acct.password);
                      setError(null);
                    }}
                    className="flex w-full items-center justify-between rounded-lg border border-surface-border bg-white px-2.5 py-1.5 text-left text-[11px] transition hover:border-ink"
                  >
                    <span className="font-semibold text-ink">{acct.name}</span>
                    <span className="text-ink-muted">
                      {acct.email} · {acct.password}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </form>
        ) : (
          <div className="mt-5 space-y-4">
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
              <p>
                Sign up is UI-only in this demo. Switch to <strong>Log in</strong> to sign in with
                a seeded Guest or Host account.
              </p>
            </div>
            <div className="pointer-events-none select-none overflow-hidden rounded-xl border border-neutral-300 opacity-60">
              <div className="border-b border-neutral-200 px-3.5 py-2.5 text-sm text-ink-subtle">
                Full name
              </div>
              <div className="border-b border-neutral-200 px-3.5 py-2.5 text-sm text-ink-subtle">
                Phone number or email
              </div>
              <div className="px-3.5 py-2.5 text-sm text-ink-subtle">Password</div>
            </div>
            <button
              type="button"
              disabled
              className="w-full cursor-not-allowed rounded-lg bg-neutral-200 px-4 py-3 text-sm font-semibold text-neutral-500"
            >
              Sign up unavailable in demo
            </button>
            <button
              type="button"
              onClick={() => setMode("login")}
              className="w-full rounded-lg border border-ink px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-surface-soft"
            >
              Go to Log in
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
