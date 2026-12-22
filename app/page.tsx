import Link from "next/link";
import { runFraudScreening } from "@/lib/fraud-rules";

const DEMO_ACCOUNTS = [
  {
    name: "Harshit",
    scenario: "Admin review queue (role: admin)",
    email: "harshit@secureledger.com",
    password: "123",
  },
  {
    name: "Rahul Sharma",
    scenario: "High amount pending debit",
    email: "rahul@example.com",
    password: "User@123",
  },
  {
    name: "Priya Patel",
    scenario: "Round-trip structuring hold",
    email: "priya@example.com",
    password: "User@123",
  },
  {
    name: "Arjun Verma",
    scenario: "New recipient and odd hours",
    email: "arjun@example.com",
    password: "User@123",
  },
  {
    name: "Sneha Kapoor",
    scenario: "Velocity spike hold",
    email: "sneha@example.com",
    password: "User@123",
  },
];

const SCREENING_RULES = [
  "High amount (₹1,00,000+ or 80%+ of account balance)",
  "Velocity spike (5 or more prior entries in 10 minutes)",
  "Round-trip structuring (matching opposite entry within 30 minutes)",
  "New recipient high-value debit (₹25,000+ to unseen recipient)",
  "Odd hours execution (00:00 to 04:59 server time)",
];

export default function HomePage() {
  // Evaluated via the real fraud engine at render time from fixed sample input
  const sampleTimestamp = new Date(2026, 8, 17, 2, 45, 0);
  const sampleScreening = runFraudScreening({
    userId: "specimen-user",
    accountId: "specimen-account",
    currentBalance: 64200,
    transaction: {
      type: "debit",
      amount: 45000,
      category: "transfer",
      description: "Transfer to CryptoNova Escrow LLC",
      recipient: "CryptoNova Escrow LLC",
      timestamp: sampleTimestamp,
    },
    recentTransactions: [],
    currentTime: sampleTimestamp,
  });

  const triggeredRules = sampleScreening.rules.filter((rule) => rule.triggered);

  return (
    <div className="space-y-8">
      {/* Two-Column Top Section on Page Background */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-6 space-y-5">
          <p className="text-[11px] uppercase tracking-[0.08em] font-mono text-text-3">
            Graphite Ledger · Rule&#8209;Based Screening
          </p>

          <h1 className="font-serif font-medium text-3xl sm:text-4xl tracking-tight text-text leading-tight">
            Account ledger with rule&#8209;based fraud screening
          </h1>

          <p className="text-sm text-text-2 leading-relaxed max-w-lg">
            SecureLedger is a demo bank ledger for tracking simulated deposits,
            expenses, and transfers. Every entry is scored synchronously against
            five deterministic rules before settlement; entries scoring 50 or
            higher are held for admin review and recorded in an audit log.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/login"
              className="h-10 px-5 inline-flex items-center rounded-[4px] border border-accent bg-accent text-on-accent text-sm font-medium hover:opacity-90 transition-opacity"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="h-10 px-5 inline-flex items-center rounded-[4px] border border-line bg-transparent text-text text-sm font-medium hover:bg-surface-2 hover:border-text-3 transition-colors"
            >
              Open account
            </Link>
          </div>
        </div>

        {/* Live Fraud Screening Terminal */}
        <div className="lg:col-span-6 bg-surface border border-line border-t-2 border-t-accent rounded-[4px] p-6 space-y-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-[11px] uppercase tracking-[0.08em] font-mono text-accent font-medium">
                Fraud screening terminal
              </span>
              <span className="text-[11px] font-mono text-text-3">
                Live engine output
              </span>
            </div>
            <div className="double-rule" />
          </div>

          <div className="border border-line bg-surface-2 rounded-[2px] px-3 py-2.5 flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-xs font-medium text-text">
              Transfer, New recipient, 02:45 IST, Rs 45,000
            </span>
            <span className="text-xs font-mono tabular-nums text-text-2">
              Balance: ₹64,200
            </span>
          </div>

          <div className="space-y-2">
            <p className="text-[11px] uppercase tracking-[0.06em] text-text-3 font-medium">
              Triggered rules
            </p>
            <div className="border border-line rounded-[2px] divide-y divide-line bg-bg">
              {triggeredRules.map((rule) => (
                <div
                  key={rule.ruleName}
                  className="px-3 py-2.5 flex items-start justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <p className="font-medium text-text">{rule.ruleName}</p>
                    {rule.reason && (
                      <p className="text-[11px] text-text-2 leading-snug">
                        {rule.reason}
                      </p>
                    )}
                  </div>
                  <span className="font-mono tabular-nums font-medium text-accent shrink-0">
                    +{rule.score}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3 pt-1">
            <div className="double-rule" />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[11px] uppercase tracking-[0.06em] text-text-3">
                  Compounded risk score
                </p>
                <p className="font-serif font-medium text-2xl text-accent tabular-nums">
                  {sampleScreening.riskScore}{" "}
                  <span className="text-xs font-mono text-text-3">/ 100</span>
                </p>
              </div>

              <span
                className={`px-2 py-1 rounded-[2px] border font-mono text-[10px] uppercase tracking-[0.06em] font-medium ${
                  sampleScreening.isFlagged
                    ? "border-accent text-accent"
                    : "border-ok text-ok"
                }`}
              >
                {sampleScreening.isFlagged ? "HELD" : "SETTLED"}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Two-Column Section: Demo Accounts & Rules List */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start pt-6 border-t border-line">
        <div className="lg:col-span-7 bg-surface border border-line border-t-2 border-t-accent rounded-[4px] overflow-hidden">
          <div className="px-6 py-4 border-b border-line flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-serif font-medium text-lg text-text">
              Demo accounts
            </h2>
            <span className="text-xs text-text-3">
              Demo logins are for local and demo use only.
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-line bg-surface-2 text-text-2 uppercase tracking-[0.05em] text-[11px]">
                  <th className="py-3 px-6 font-medium">Name</th>
                  <th className="py-3 px-4 font-medium">Scenario</th>
                  <th className="py-3 px-4 font-medium">Email</th>
                  <th className="py-3 px-6 font-medium">Password</th>
                </tr>
              </thead>
              <tbody className="ledger-ruled-rows">
                {DEMO_ACCOUNTS.map((acct) => (
                  <tr
                    key={acct.email}
                    className="bg-surface hover:bg-surface-2 transition-colors"
                  >
                    <td className="py-3.5 px-6 font-medium text-text whitespace-nowrap">
                      {acct.name}
                    </td>
                    <td className="py-3.5 px-4 text-text-2">{acct.scenario}</td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-text whitespace-nowrap">
                      {acct.email}
                    </td>
                    <td className="py-3.5 px-6 font-mono tabular-nums text-text-2 whitespace-nowrap">
                      {acct.password}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 bg-surface border border-line border-t-2 border-t-accent rounded-[4px] p-6 space-y-3">
          <div className="space-y-2">
            <h2 className="font-serif font-medium text-lg text-text">
              Screening rules
            </h2>
            <div className="double-rule" />
          </div>

          <ol className="divide-y divide-line text-xs">
            {SCREENING_RULES.map((ruleText, idx) => (
              <li
                key={ruleText}
                className="py-3 flex items-baseline gap-3 leading-relaxed"
              >
                <span className="font-mono tabular-nums text-accent font-medium shrink-0">
                  {String(idx + 1).padStart(2, "0")}.
                </span>
                <span className="text-text-2">{ruleText}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Enterprise Architecture Strip */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-6 border-t border-line">
        <div className="bg-surface border border-line border-t-2 border-t-accent rounded-[4px] p-6 space-y-2">
          <p className="text-[11px] uppercase tracking-[0.06em] font-mono text-text-3">
            01 · Compliance
          </p>
          <h3 className="font-serif font-medium text-base text-text">
            Audit Trail
          </h3>
          <p className="text-xs text-text-2 leading-relaxed">
            Every admin approve or reject decision writes an append-only audit
            record with actor ID, transaction reference, note, and timestamp.
          </p>
        </div>

        <div className="bg-surface border border-line border-t-2 border-t-accent rounded-[4px] p-6 space-y-2">
          <p className="text-[11px] uppercase tracking-[0.06em] font-mono text-text-3">
            02 · Accounting
          </p>
          <h3 className="font-serif font-medium text-base text-text">
            Immutable Ledger
          </h3>
          <p className="text-xs text-text-2 leading-relaxed">
            Entries cannot be edited or deleted once posted. Flagged debits stay
            held until settled or rejected without mutating historical records.
          </p>
        </div>

        <div className="bg-surface border border-line border-t-2 border-t-accent rounded-[4px] p-6 space-y-2">
          <p className="text-[11px] uppercase tracking-[0.06em] font-mono text-text-3">
            03 · Screening
          </p>
          <h3 className="font-serif font-medium text-base text-text">
            Risk Engine
          </h3>
          <p className="text-xs text-text-2 leading-relaxed">
            Five deterministic rules evaluate amount, velocity, round-trip
            structuring, unseen recipients, and odd hours synchronously on write.
          </p>
        </div>
      </section>
    </div>
  );
}
