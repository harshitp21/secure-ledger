"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";

export default function Navbar() {
  const { data: session, status } = useSession();
  const pathname = usePathname();

  const isAdmin = session?.user?.role === "admin";

  return (
    <header className="bg-nav border-b border-line">
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-6">
          <Link
            href="/"
            className="font-serif font-medium text-xl tracking-tight text-text hover:text-accent transition-colors"
          >
            SecureLedger
          </Link>

          {session && (
            <nav className="flex items-center gap-5 text-sm" aria-label="Primary">
              <Link
                href="/dashboard"
                className={`py-1 border-b-2 transition-colors ${
                  pathname === "/dashboard"
                    ? "border-accent text-text font-medium"
                    : "border-transparent text-text-2 hover:text-text"
                }`}
              >
                Ledger
              </Link>

              {isAdmin && (
                <Link
                  href="/admin"
                  className={`py-1 border-b-2 transition-colors ${
                    pathname === "/admin"
                      ? "border-accent text-text font-medium"
                      : "border-transparent text-text-2 hover:text-text"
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
            <span className="text-text-3 font-mono">Loading...</span>
          ) : session ? (
            <>
              <div className="flex items-center gap-2">
                <span className="font-medium text-text">
                  {session.user.name}
                </span>
                <span className="font-mono uppercase text-[11px] tracking-[0.06em] text-text-3">
                  [{isAdmin ? "Admin" : "User"}]
                </span>
              </div>

              <button
                type="button"
                onClick={() => signOut({ callbackUrl: "/login" })}
                className="h-10 px-4 inline-flex items-center rounded-[4px] border border-line bg-transparent text-text hover:bg-surface-2 hover:border-text-3 font-medium transition-colors"
              >
                Sign out
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              {pathname !== "/login" && (
                <Link
                  href="/login"
                  className="h-10 px-4 inline-flex items-center rounded-[4px] border border-line bg-transparent text-text hover:bg-surface-2 hover:border-text-3 font-medium transition-colors"
                >
                  Sign in
                </Link>
              )}
              {pathname !== "/signup" && (
                <Link
                  href="/signup"
                  className="h-10 px-4 inline-flex items-center rounded-[4px] border border-accent bg-accent text-on-accent font-medium hover:opacity-90 transition-opacity"
                >
                  Open account
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
