"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";

export default function Navbar() {
  const { data: session, status } = useSession();
  const pathname = usePathname();

  const isAdmin = session?.user?.role === "admin";

  return (
    <header className="border-b border-line bg-paper">
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-6">
          <Link
            href="/"
            className="font-serif text-lg font-semibold tracking-tight text-ink hover:text-accent transition-colors"
          >
            SecureLedger
          </Link>

          {session && (
            <nav className="flex items-center gap-4 text-sm" aria-label="Primary">
              <Link
                href="/dashboard"
                className={`py-1 border-b-2 transition-colors ${
                  pathname === "/dashboard"
                    ? "border-accent text-ink font-medium"
                    : "border-transparent text-ink-2 hover:text-ink"
                }`}
              >
                Ledger
              </Link>

              {isAdmin && (
                <Link
                  href="/admin"
                  className={`py-1 border-b-2 transition-colors ${
                    pathname === "/admin"
                      ? "border-accent text-ink font-medium"
                      : "border-transparent text-ink-2 hover:text-ink"
                  }`}
                >
                  Admin queue
                </Link>
              )}
            </nav>
          )}
        </div>

        <div className="flex items-center gap-3 text-xs">
          {status === "loading" ? (
            <span className="text-ink-2 font-mono">Loading...</span>
          ) : session ? (
            <>
              <div className="flex items-center gap-2 text-ink-2">
                <span className="font-medium text-ink">{session.user.name}</span>
                <span className="font-mono uppercase text-[11px] tracking-wider text-ink-2">
                  [{isAdmin ? "Admin" : "User"}]
                </span>
              </div>

              <button
                type="button"
                onClick={() => signOut({ callbackUrl: "/login" })}
                className="px-3 py-1.5 rounded-[3px] border border-line bg-paper hover:bg-paper-2 text-ink font-medium transition-colors"
              >
                Sign out
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="px-3 py-1.5 rounded-[3px] border border-line bg-paper hover:bg-paper-2 text-ink font-medium transition-colors"
              >
                Sign in
              </Link>
              <Link
                href="/signup"
                className="px-3 py-1.5 rounded-[3px] border border-accent bg-accent text-[#F4F6F3] hover:opacity-95 font-medium transition-opacity"
              >
                Open account
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
