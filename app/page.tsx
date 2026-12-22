import Link from "next/link";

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

export default function HomePage() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start py-4">
      <section className="lg:col-span-5 space-y-5">
        <h1 className="font-serif text-3xl font-semibold tracking-tight text-ink leading-snug">
          Account ledger with rule-based fraud screening
        </h1>

        <p className="text-sm text-ink-2 leading-relaxed">
          SecureLedger is a demo bank-style ledger for tracking simulated deposits,
          expenses, and transfers. Every transaction is scored synchronously against
          five deterministic rules before settlement. Entries scoring 50 or higher
          are held as pending until an admin approves or rejects them and records
          the decision in an audit log.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Link
            href="/login"
            className="px-4 py-2 rounded-[3px] border border-accent bg-accent text-[#F4F6F3] text-sm font-medium hover:opacity-95 transition-opacity"
          >
            Sign in
          </Link>
          <Link
            href="/signup"
            className="px-4 py-2 rounded-[3px] border border-line bg-paper text-ink text-sm font-medium hover:bg-paper-2 transition-colors"
          >
            Open simulated account
          </Link>
        </div>

        <div className="pt-4 border-t border-line space-y-2 text-xs text-ink-2">
          <p className="uppercase tracking-wider font-medium text-ink text-[11px]">
            Screening rules evaluated on every entry
          </p>
          <ul className="space-y-1 list-disc pl-4">
            <li>High amount (₹1,00,000+ or 80%+ of account balance)</li>
            <li>Velocity spike (5 or more prior entries in 10 minutes)</li>
            <li>Round-trip structuring (matching opposite entry within 30 minutes)</li>
            <li>New recipient high-value debit (₹25,000+ to unseen recipient)</li>
            <li>Odd hours execution (00:00 to 04:59 server time)</li>
          </ul>
        </div>
      </section>

      <section className="lg:col-span-7 border border-line rounded-[3px] bg-paper overflow-hidden">
        <div className="px-4 py-3 border-b border-line bg-paper-2 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-serif text-base font-semibold text-ink">
            Demo accounts
          </h2>
          <span className="text-xs text-ink-2">
            Demo logins are for local and demo use only.
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-line bg-paper-2/60 text-ink-2 uppercase tracking-wider text-[11px]">
                <th className="py-2.5 px-4 font-medium">Name</th>
                <th className="py-2.5 px-4 font-medium">Scenario</th>
                <th className="py-2.5 px-4 font-medium">Email</th>
                <th className="py-2.5 px-4 font-medium">Password</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {DEMO_ACCOUNTS.map((acct, idx) => (
                <tr
                  key={acct.email}
                  className={idx % 2 === 1 ? "bg-paper-2/40" : "bg-paper"}
                >
                  <td className="py-2.5 px-4 font-medium text-ink whitespace-nowrap">
                    {acct.name}
                  </td>
                  <td className="py-2.5 px-4 text-ink-2">{acct.scenario}</td>
                  <td className="py-2.5 px-4 font-mono tabular-nums text-ink whitespace-nowrap">
                    {acct.email}
                  </td>
                  <td className="py-2.5 px-4 font-mono tabular-nums text-ink-2 whitespace-nowrap">
                    {acct.password}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
