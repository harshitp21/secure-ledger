"use client";

import { Suspense, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

const QUICK_ACCOUNTS = [
  {
    name: "Harshit",
    role: "Admin",
    scenario: "Review queue (pass: 123)",
    email: "harshit@secureledger.com",
    password: "123",
  },
  {
    name: "Rahul Sharma",
    role: "User",
    scenario: "High-amount demo",
    email: "rahul@example.com",
    password: "User@123",
  },
  {
    name: "Priya Patel",
    role: "User",
    scenario: "Round-trip demo",
    email: "priya@example.com",
    password: "User@123",
  },
  {
    name: "Arjun Verma",
    role: "User",
    scenario: "Odd hours demo",
    email: "arjun@example.com",
    password: "User@123",
  },
  {
    name: "Sneha Kapoor",
    role: "User",
    scenario: "Velocity spike demo",
    email: "sneha@example.com",
    password: "User@123",
  },
];

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await signIn("credentials", {
        redirect: false,
        email: email.trim().toLowerCase(),
        password,
        callbackUrl,
      });

      if (res?.error) {
        setError(res.error);
        setLoading(false);
      } else {
        router.push(callbackUrl);
        router.refresh();
      }
    } catch {
      setError("An unexpected error occurred. Please try again.");
      setLoading(false);
    }
  };

  const handleQuickLogin = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError(null);
    setLoading(true);

    signIn("credentials", {
      redirect: false,
      email: demoEmail,
      password: demoPass,
      callbackUrl,
    }).then((res) => {
      if (res?.error) {
        setError(res.error);
        setLoading(false);
      } else {
        router.push(callbackUrl);
        router.refresh();
      }
    });
  };

  return (
    <div className="max-w-[440px] space-y-6 py-2">
      <div className="bg-surface border border-line border-t-2 border-t-accent rounded-[3px] p-6 space-y-5">
        <div className="space-y-2">
          <h1 className="font-serif font-medium text-2xl text-text">Sign in</h1>
          <p className="text-xs text-text-2">
            Access your simulated ledger or the admin review queue.
          </p>
          <div className="double-rule" />
        </div>

        {error && (
          <div
            role="alert"
            className="border border-danger bg-surface-2 px-3 py-2.5 rounded-[3px] text-xs text-danger"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="block text-[11px] uppercase tracking-[0.06em] font-medium text-text-3 mb-2"
            >
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full border border-line bg-surface-2 rounded-[3px] px-3 py-2 text-sm text-text placeholder:text-text-2/70 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-[11px] uppercase tracking-[0.06em] font-medium text-text-3 mb-2"
            >
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full border border-line bg-surface-2 rounded-[3px] px-3 py-2 text-sm text-text placeholder:text-text-2/70 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-[3px] border border-accent bg-accent text-on-accent text-sm font-medium hover:opacity-90 disabled:opacity-50 transition-opacity"
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <div className="pt-4 border-t border-line space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[11px] uppercase tracking-[0.06em] font-medium text-text-3">
              Demo accounts
            </span>
            <span className="text-[11px] text-text-3">
              Local and demo use only
            </span>
          </div>

          <div className="border border-line rounded-[3px] divide-y divide-line">
            {QUICK_ACCOUNTS.map((acct) => (
              <button
                key={acct.email}
                type="button"
                disabled={loading}
                onClick={() => handleQuickLogin(acct.email, acct.password)}
                className="w-full px-3 py-2 bg-surface hover:bg-surface-2 flex items-center justify-between gap-3 text-left text-xs transition-colors disabled:opacity-50"
              >
                <span className="font-medium text-text truncate">
                  {acct.name}
                </span>
                <span className="font-mono uppercase text-[10px] tracking-[0.06em] text-accent shrink-0">
                  {acct.role}
                </span>
                <span className="text-text-2 truncate text-right">
                  {acct.scenario}
                </span>
              </button>
            ))}
          </div>
        </div>

        <p className="text-xs text-text-2 pt-1">
          Need an account?{" "}
          <Link
            href="/signup"
            className="text-accent font-medium underline underline-offset-4"
          >
            Open a simulated account
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="py-8 text-sm text-text-2 font-mono">
          Loading sign-in form...
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
