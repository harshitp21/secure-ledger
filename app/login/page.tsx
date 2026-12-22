"use client";

import { Suspense, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

const QUICK_ACCOUNTS = [
  {
    label: "Rahul Sharma (User)",
    detail: "High-amount demo",
    email: "rahul@example.com",
    password: "User@123",
  },
  {
    label: "Harshit (Admin)",
    detail: "Review queue · pass: 123",
    email: "harshit@secureledger.com",
    password: "123",
  },
  {
    label: "Priya Patel (User)",
    detail: "Round-trip demo",
    email: "priya@example.com",
    password: "User@123",
  },
  {
    label: "Arjun Verma (User)",
    detail: "Odd hours demo",
    email: "arjun@example.com",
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
    <div className="max-w-[460px] space-y-6 py-4">
      <div className="space-y-1">
        <h1 className="font-serif text-2xl font-semibold text-ink">Sign in</h1>
        <p className="text-sm text-ink-2">
          Access your simulated account ledger or the admin review queue.
        </p>
      </div>

      <div className="border border-line rounded-[3px] bg-paper-2/40 p-6 space-y-5">
        {error && (
          <div
            role="alert"
            className="border border-danger bg-paper px-3 py-2.5 rounded-[3px] text-xs text-danger"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="block text-xs font-medium text-ink mb-1.5"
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
              className="w-full border border-line bg-paper rounded-[3px] px-3 py-2 text-sm text-ink placeholder:text-ink-2/60 focus:outline-none focus:border-accent"
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-xs font-medium text-ink mb-1.5"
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
              className="w-full border border-line bg-paper rounded-[3px] px-3 py-2 text-sm text-ink placeholder:text-ink-2/60 focus:outline-none focus:border-accent"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2 px-4 rounded-[3px] border border-accent bg-accent text-[#F4F6F3] text-sm font-medium hover:opacity-95 disabled:opacity-50 transition-opacity"
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <div className="pt-4 border-t border-line space-y-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs font-medium text-ink">
              Demo credentials
            </span>
            <span className="text-[11px] text-ink-2">
              Local and demo use only
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {QUICK_ACCOUNTS.map((acct) => (
              <button
                key={acct.email}
                type="button"
                disabled={loading}
                onClick={() => handleQuickLogin(acct.email, acct.password)}
                className="p-2.5 rounded-[3px] border border-line bg-paper hover:bg-paper-2 text-left transition-colors disabled:opacity-50"
              >
                <div className="text-xs font-medium text-ink">
                  {acct.label}
                </div>
                <div className="text-[11px] text-ink-2 truncate">
                  {acct.detail}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      <p className="text-xs text-ink-2">
        Need an account?{" "}
        <Link
          href="/signup"
          className="text-accent font-medium underline underline-offset-4"
        >
          Open a simulated account (₹50,000 starting balance)
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="py-8 text-sm text-ink-2 font-mono">Loading form...</div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
