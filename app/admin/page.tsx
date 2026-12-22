"use client";

import { useEffect, useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  CartesianGrid,
} from "recharts";
import { formatCurrency, formatDate } from "@/lib/utils";

interface FlaggedTx {
  _id: string;
  type: "credit" | "debit";
  amount: number;
  category: string;
  description: string;
  recipient?: string;
  riskScore: number;
  flagReasons: string[];
  status: "pending" | "completed" | "rejected";
  timestamp: string;
  user?: {
    id: string;
    name: string;
    email: string;
  };
  account?: {
    id: string;
    accountNumber: string;
    balance: number;
    accountType: string;
  };
}

interface AuditItem {
  _id: string;
  action: "approve" | "reject";
  note?: string;
  timestamp: string;
  admin?: {
    id: string;
    name: string;
    email: string;
  };
  transaction?: {
    id: string;
    amount: number;
    type: string;
    category: string;
    description: string;
    status: string;
    riskScore: number;
  };
}

const RULE_BAR_COLORS = [
  "#A32A2A",
  "#A8641A",
  "#1F5F4A",
  "#4D5B54",
  "#2B463B",
];

function formatRuleTick(name: string): string {
  return name
    .replace(" Rule", "")
    .replace(" Spike", "")
    .replace(" Structuring", "")
    .replace(" High-Value", "");
}

export default function AdminPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [flaggedTxs, setFlaggedTxs] = useState<FlaggedTx[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [auditLogs, setAuditLogs] = useState<AuditItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [tab, setTab] = useState<"pending" | "resolved">("pending");
  const [sortBy, setSortBy] = useState<"riskScore" | "timestamp" | "amount">(
    "riskScore"
  );

  // Inline note state keyed by transaction id
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    } else if (status === "authenticated" && session?.user?.role !== "admin") {
      router.push("/dashboard?error=UnauthorizedAdminAccess");
    }
  }, [status, session, router]);

  const fetchFlagged = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/admin/flagged?status=${tab}&sortBy=${sortBy}&order=desc`
      );
      if (res.ok) {
        const data = await res.json();
        setFlaggedTxs(data.transactions);
      }
    } catch (err) {
      console.error("Failed to load flagged transactions:", err);
    }
  }, [tab, sortBy]);

  const fetchAnalyticsAndLogs = useCallback(async () => {
    try {
      const [resAnalytics, resLogs] = await Promise.all([
        fetch("/api/admin/analytics"),
        fetch("/api/admin/audit-log?limit=25"),
      ]);

      if (resAnalytics.ok) {
        const data = await resAnalytics.json();
        setAnalytics(data);
      }
      if (resLogs.ok) {
        const logsData = await resLogs.json();
        setAuditLogs(logsData.logs);
      }
    } catch (err) {
      console.error("Failed to fetch admin analytics:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (session?.user?.role === "admin") {
      fetchFlagged();
      fetchAnalyticsAndLogs();
    }
  }, [session, fetchFlagged, fetchAnalyticsAndLogs]);

  const handleRefresh = () => {
    setActionError(null);
    fetchFlagged();
    fetchAnalyticsAndLogs();
  };

  const handleInlineAction = async (
    txId: string,
    action: "approve" | "reject"
  ) => {
    setSubmittingId(txId);
    setActionError(null);

    try {
      const note = notesById[txId]?.trim() || undefined;
      const res = await fetch(`/api/admin/transactions/${txId}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, note }),
      });

      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error || "Failed to execute decision");
        setSubmittingId(null);
        return;
      }

      setNotesById((prev) => {
        const next = { ...prev };
        delete next[txId];
        return next;
      });
      setSubmittingId(null);
      handleRefresh();
    } catch {
      setActionError("Network error while submitting decision");
      setSubmittingId(null);
    }
  };

  if (status === "loading" || (loading && !analytics)) {
    return (
      <div className="py-12 text-sm text-ink-2 font-mono">
        Loading admin review queue...
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-line">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-ink tracking-tight">
            Admin review queue
          </h1>
          <p className="text-xs text-ink-2 mt-1">
            Flagged transactions awaiting review, rule breakdown, and audit log.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          className="self-start sm:self-auto px-3 py-1.5 rounded-[3px] border border-line bg-paper hover:bg-paper-2 text-xs font-medium text-ink transition-colors"
        >
          Refresh queue
        </button>
      </div>

      {/* Summary Strip */}
      <section
        aria-label="Queue summary"
        className="border-t border-l border-line rounded-[3px] bg-paper grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="p-4 border-r border-b border-line space-y-1">
          <p className="text-[11px] uppercase tracking-[0.06em] text-ink-2 font-medium">
            Pending review
          </p>
          <p className="text-xl font-mono tabular-nums font-semibold text-warn">
            {analytics?.pendingCount || 0}
          </p>
          <p className="text-[11px] text-ink-2">Awaiting decision</p>
        </div>

        <div className="p-4 border-r border-b border-line space-y-1">
          <p className="text-[11px] uppercase tracking-[0.06em] text-ink-2 font-medium">
            Pending value
          </p>
          <p className="text-xl font-mono tabular-nums font-semibold text-ink">
            {formatCurrency(analytics?.pendingValue || 0)}
          </p>
          <p className="text-[11px] text-ink-2">Held prior to settlement</p>
        </div>

        <div className="p-4 border-r border-b border-line space-y-1">
          <p className="text-[11px] uppercase tracking-[0.06em] text-ink-2 font-medium">
            Most common rule
          </p>
          <p className="text-sm font-medium text-ink truncate pt-1">
            {analytics?.mostCommonRule || "None"}
          </p>
          <p className="text-[11px] text-ink-2">Top triggered rule</p>
        </div>

        <div className="p-4 border-r border-b border-line space-y-1">
          <p className="text-[11px] uppercase tracking-[0.06em] text-ink-2 font-medium">
            Decisions logged
          </p>
          <p className="text-xl font-mono tabular-nums font-semibold text-ink flex items-baseline gap-1.5">
            <span className="text-accent">
              {analytics?.adjudicationStats?.approved || 0}
            </span>
            <span className="text-ink-2 text-sm">/</span>
            <span className="text-danger">
              {analytics?.adjudicationStats?.rejected || 0}
            </span>
          </p>
          <p className="text-[11px] text-ink-2">Approved / rejected</p>
        </div>
      </section>

      {/* Rule Distribution Chart */}
      {analytics?.ruleFrequencies && (
        <section className="p-5 rounded-[3px] border border-line bg-paper space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-line">
            <h2 className="font-serif text-base font-semibold text-ink">
              Rule trigger counts
            </h2>
            <span className="text-[11px] text-ink-2">
              Across all flagged entries
            </span>
          </div>

          <div className="h-56 w-full pt-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={analytics.ruleFrequencies}
                margin={{ top: 8, right: 8, left: -20, bottom: 24 }}
              >
                <CartesianGrid
                  strokeDasharray="2 2"
                  stroke="#CBD3CC"
                  vertical={false}
                />
                <XAxis
                  dataKey="name"
                  stroke="#4D5B54"
                  fontSize={10}
                  tickLine={false}
                  axisLine={{ stroke: "#CBD3CC" }}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                  height={42}
                  tickFormatter={formatRuleTick}
                />
                <YAxis
                  stroke="#4D5B54"
                  fontSize={10}
                  tickLine={false}
                  axisLine={{ stroke: "#CBD3CC" }}
                  allowDecimals={false}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-paper border border-line p-2.5 rounded-[3px] text-xs space-y-0.5">
                          <p className="font-medium text-ink">
                            {payload[0].payload.name}
                          </p>
                          <p className="text-ink-2 font-mono tabular-nums">
                            {payload[0].value} count
                          </p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar dataKey="count" radius={[2, 2, 0, 0]}>
                  {analytics.ruleFrequencies.map((_: any, index: number) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={RULE_BAR_COLORS[index % RULE_BAR_COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* Flagged Transactions Queue */}
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border border-line bg-paper-2/50 p-3 rounded-[3px]">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTab("pending")}
              className={`px-3 py-1.5 rounded-[3px] border text-xs font-medium transition-colors ${
                tab === "pending"
                  ? "border-accent bg-paper text-ink"
                  : "border-line bg-paper-2/40 text-ink-2 hover:text-ink"
              }`}
            >
              Pending ({analytics?.pendingCount || 0})
            </button>
            <button
              type="button"
              onClick={() => setTab("resolved")}
              className={`px-3 py-1.5 rounded-[3px] border text-xs font-medium transition-colors ${
                tab === "resolved"
                  ? "border-accent bg-paper text-ink"
                  : "border-line bg-paper-2/40 text-ink-2 hover:text-ink"
              }`}
            >
              Resolved
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <label htmlFor="admin-sort" className="text-ink-2">
              Sort by
            </label>
            <select
              id="admin-sort"
              value={sortBy}
              onChange={(e: any) => setSortBy(e.target.value)}
              className="border border-line bg-paper rounded-[3px] px-2.5 py-1.5 text-xs text-ink focus:outline-none focus:border-accent"
            >
              <option value="riskScore">Highest risk score</option>
              <option value="timestamp">Most recent</option>
              <option value="amount">Largest amount</option>
            </select>
          </div>
        </div>

        {actionError && (
          <div
            role="alert"
            className="border border-danger bg-paper px-3 py-2.5 rounded-[3px] text-xs text-danger"
          >
            {actionError}
          </div>
        )}

        <div className="border border-line rounded-[3px] bg-paper overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-line bg-paper-2 text-[11px] uppercase tracking-[0.05em] text-ink-2 font-medium">
                  <th className="py-2.5 px-4">Account</th>
                  <th className="py-2.5 px-4">Transaction</th>
                  <th className="py-2.5 px-4 text-right">Amount</th>
                  <th className="py-2.5 px-4 text-right">Risk</th>
                  <th className="py-2.5 px-4">Rule triggers</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {flaggedTxs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-ink-2">
                      {tab === "pending"
                        ? "No pending flagged transactions."
                        : "No resolved flagged transactions on record."}
                    </td>
                  </tr>
                ) : (
                  flaggedTxs.map((tx, idx) => {
                    const isBusy = submittingId === tx._id;

                    return (
                      <tr
                        key={tx._id}
                        className={`align-top ${
                          idx % 2 === 1 ? "bg-paper-2/35" : "bg-paper"
                        }`}
                      >
                        <td className="py-3 px-4 whitespace-nowrap">
                          <p className="font-medium text-ink">
                            {tx.user?.name || "Unknown"}
                          </p>
                          <p className="text-[11px] text-ink-2">
                            {tx.user?.email}
                          </p>
                          <p className="text-[11px] font-mono tabular-nums text-ink-2 mt-0.5">
                            {tx.account?.accountNumber}
                          </p>
                        </td>

                        <td className="py-3 px-4 min-w-[180px]">
                          <p className="font-medium text-ink">
                            {tx.description}
                          </p>
                          <p className="text-[11px] text-ink-2 mt-0.5">
                            <span className="capitalize">{tx.category}</span>
                            {tx.recipient ? ` · To: ${tx.recipient}` : ""}
                          </p>
                          <p className="text-[11px] font-mono tabular-nums text-ink-2 mt-0.5">
                            {formatDate(tx.timestamp)}
                          </p>
                        </td>

                        <td className="py-3 px-4 text-right font-mono tabular-nums font-medium whitespace-nowrap">
                          <span
                            className={
                              tx.type === "debit" ? "text-danger" : "text-accent"
                            }
                          >
                            {tx.type === "debit" ? "-" : "+"}
                            {formatCurrency(tx.amount)}
                          </span>
                        </td>

                        <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                          <span className="font-semibold text-danger">
                            {tx.riskScore}
                          </span>
                        </td>

                        <td className="py-3 px-4 min-w-[220px] max-w-xs">
                          <ul className="space-y-1 text-[11px] text-ink-2 list-disc pl-3.5">
                            {tx.flagReasons?.map((reason, rIdx) => (
                              <li key={rIdx} className="leading-snug">
                                {reason}
                              </li>
                            ))}
                          </ul>
                        </td>

                        <td className="py-3 px-4 whitespace-nowrap">
                          {tx.status === "pending" && (
                            <span className="inline-flex items-center gap-1.5 text-warn font-medium">
                              <span className="w-1.5 h-1.5 rounded-full bg-warn" />
                              <span>Pending</span>
                            </span>
                          )}
                          {tx.status === "completed" && (
                            <span className="inline-flex items-center gap-1.5 text-ink">
                              <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                              <span>Completed</span>
                            </span>
                          )}
                          {tx.status === "rejected" && (
                            <span className="inline-flex items-center gap-1.5 text-danger">
                              <span className="w-1.5 h-1.5 rounded-full bg-danger" />
                              <span>Rejected</span>
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-4 min-w-[210px]">
                          {tx.status === "pending" ? (
                            <div className="space-y-2">
                              <input
                                type="text"
                                aria-label={`Audit note for ${tx.description}`}
                                placeholder="Inline note (optional)..."
                                disabled={isBusy}
                                value={notesById[tx._id] || ""}
                                onChange={(e) =>
                                  setNotesById((prev) => ({
                                    ...prev,
                                    [tx._id]: e.target.value,
                                  }))
                                }
                                className="w-full border border-line bg-paper rounded-[3px] px-2.5 py-1 text-xs text-ink placeholder:text-ink-2/60 focus:outline-none focus:border-accent disabled:opacity-50"
                              />
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    handleInlineAction(tx._id, "approve")
                                  }
                                  className="px-2.5 py-1 rounded-[3px] border border-accent bg-accent text-[#F4F6F3] text-[11px] font-medium hover:opacity-95 disabled:opacity-50 transition-opacity"
                                >
                                  {isBusy ? "Saving..." : "Approve"}
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    handleInlineAction(tx._id, "reject")
                                  }
                                  className="px-2.5 py-1 rounded-[3px] border border-danger bg-paper hover:bg-paper-2 text-danger text-[11px] font-medium disabled:opacity-50 transition-colors"
                                >
                                  Reject
                                </button>
                              </div>
                            </div>
                          ) : (
                            <span className="text-[11px] text-ink-2">
                              Finalized
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Audit Trail */}
      <section className="space-y-3 pt-4 border-t border-line">
        <div>
          <h2 className="font-serif text-lg font-semibold text-ink">
            Audit log
          </h2>
          <p className="text-xs text-ink-2">
            Recorded admin approve and reject actions.
          </p>
        </div>

        <div className="border border-line rounded-[3px] bg-paper overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-line bg-paper-2 text-[11px] uppercase tracking-[0.05em] text-ink-2 font-medium">
                  <th className="py-2.5 px-4">Admin</th>
                  <th className="py-2.5 px-4">Action</th>
                  <th className="py-2.5 px-4">Transaction</th>
                  <th className="py-2.5 px-4">Note</th>
                  <th className="py-2.5 px-4 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-ink-2">
                      No audit log entries found.
                    </td>
                  </tr>
                ) : (
                  auditLogs.map((log, idx) => (
                    <tr
                      key={log._id}
                      className={idx % 2 === 1 ? "bg-paper-2/35" : "bg-paper"}
                    >
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <p className="font-medium text-ink">
                          {log.admin?.name || "System Admin"}
                        </p>
                        <p className="text-[11px] text-ink-2">
                          {log.admin?.email}
                        </p>
                      </td>

                      <td className="py-2.5 px-4 whitespace-nowrap">
                        {log.action === "approve" ? (
                          <span className="inline-flex items-center gap-1.5 text-accent font-medium">
                            <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                            <span>Approve</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-danger font-medium">
                            <span className="w-1.5 h-1.5 rounded-full bg-danger" />
                            <span>Reject</span>
                          </span>
                        )}
                      </td>

                      <td className="py-2.5 px-4 min-w-[160px]">
                        <p className="text-ink">
                          {log.transaction?.description || "Transaction"}
                        </p>
                        {log.transaction?.amount && (
                          <p className="font-mono tabular-nums text-[11px] text-ink-2">
                            {formatCurrency(log.transaction.amount)} (
                            {log.transaction.type})
                          </p>
                        )}
                      </td>

                      <td className="py-2.5 px-4 text-ink-2 min-w-[200px] max-w-sm">
                        {log.note || "No note"}
                      </td>

                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-ink-2 whitespace-nowrap">
                        {formatDate(log.timestamp)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
