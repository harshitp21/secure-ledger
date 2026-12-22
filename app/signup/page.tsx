"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function SignupPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [accountType, setAccountType] = useState<"savings" | "current">(
    "savings"
  );
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          accountType,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to register account");
        setLoading(false);
        return;
      }

      const signInRes = await signIn("credentials", {
        redirect: false,
        email: email.trim().toLowerCase(),
        password,
      });

      if (signInRes?.error) {
        router.push("/login?registered=true");
      } else {
        router.push("/dashboard");
        router.refresh();
      }
    } catch {
      setError("An unexpected error occurred during signup");
      setLoading(false);
    }
  };

  return (
    <div className="max-w-[440px] space-y-6 py-2">
      <div className="bg-surface border border-line border-t-2 border-t-accent rounded-[3px] p-6 space-y-5">
        <div className="space-y-2">
          <h1 className="font-serif font-medium text-2xl text-text">
            Open an account
          </h1>
          <p className="text-xs text-text-2">
            Provisioned with a simulated{" "}
            <span className="font-mono tabular-nums text-accent">
              ₹50,000.00
            </span>{" "}
            opening balance.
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
              htmlFor="signup-name"
              className="block text-[11px] uppercase tracking-[0.06em] font-medium text-text-3 mb-2"
            >
              Full name
            </label>
            <input
              id="signup-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Vikram Malhotra"
              className="w-full border border-line bg-surface-2 rounded-[3px] px-3 py-2 text-sm text-text placeholder:text-text-2/70 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="signup-email"
              className="block text-[11px] uppercase tracking-[0.06em] font-medium text-text-3 mb-2"
            >
              Email address
            </label>
            <input
              id="signup-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="vikram@example.com"
              className="w-full border border-line bg-surface-2 rounded-[3px] px-3 py-2 text-sm text-text placeholder:text-text-2/70 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="signup-password"
              className="block text-[11px] uppercase tracking-[0.06em] font-medium text-text-3 mb-2"
            >
              Password
            </label>
            <input
              id="signup-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full border border-line bg-surface-2 rounded-[3px] px-3 py-2 text-sm text-text placeholder:text-text-2/70 focus:outline-none"
            />
            <p className="text-[11px] text-text-3 mt-1">
              Minimum 6 characters; hashed with bcrypt before storage.
            </p>
          </div>

          <div>
            <span className="block text-[11px] uppercase tracking-[0.06em] font-medium text-text-3 mb-2">
              Account type
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setAccountType("savings")}
                className={`py-2 px-3 rounded-[3px] border text-xs font-medium transition-colors ${
                  accountType === "savings"
                    ? "border-accent bg-surface-2 text-text"
                    : "border-line bg-bg text-text-2 hover:text-text"
                }`}
              >
                Savings account
              </button>
              <button
                type="button"
                onClick={() => setAccountType("current")}
                className={`py-2 px-3 rounded-[3px] border text-xs font-medium transition-colors ${
                  accountType === "current"
                    ? "border-accent bg-surface-2 text-text"
                    : "border-line bg-bg text-text-2 hover:text-text"
                }`}
              >
                Current account
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-[3px] border border-accent bg-accent text-on-accent text-sm font-medium hover:opacity-90 disabled:opacity-50 transition-opacity"
          >
            {loading ? "Creating account..." : "Create account"}
          </button>
        </form>

        <p className="text-xs text-text-2 pt-1">
          Already registered?{" "}
          <Link
            href="/login"
            className="text-accent font-medium underline underline-offset-4"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
