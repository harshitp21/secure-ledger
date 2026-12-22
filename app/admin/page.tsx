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

// Bloomberg-restrained palette: danger, amber, muted green, warm gray, muted gray
const RULE_BAR_COLORS = [
  "#B85C4A", // danger (muted terracotta)
  "#C79B3B", // accent (amber)
  "#6B9474", // ok (muted green)
  "#A8A8A3", // warm gray
  "#7C7C76", // muted stone
];

function formatRuleTick(name: string): string {
  return name
    .replace(" Rule", "")
    .replace(" Spike", "")
    .replace(" Structuring", "")
    .replace(" High-Value", "");
}

function formatAmountDigits(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

const RISK_THRESHOLDS = [1, 21, 41, 61, 81];

function RiskSegmentBar({ score }: { score: number }) {
  return (
    <div
      className="flex items-center justify-end gap-[2px] mt-1"
      aria-label={`Risk score ${score} out of 100`}
    >
      {RISK_THRESHOLDS.map((threshold, idx) => {
        const active = score >= threshold;
        const colorClass = !active
          ? "bg-surface-2 border border-line"
          : idx < 3
          ? "bg-accent border border-accent"
          : "bg-danger border border-danger";

        return (
          <span
            key={threshold}
            className={`w-2.5 h-1.5 rounded-[1px] inline-block ${colorClass}`}
          />
        );
      })}
    </div>
  );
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
      <div className="py-12 text-sm text-text-2 font-mono">
        Loading admin review queue...
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="space-y-2">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-serif font-medium text-2xl sm:text-3xl text-text tracking-tight">
              Admin review queue
            </h1>
            <p className="text-xs text-text-2 mt-1">
              Flagged transactions awaiting review, rule breakdown, and audit log.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            className="self-start sm:self-auto px-3 py-1.5 rounded-[3px] border border-line bg-surface hover:bg-surface-2 text-xs font-medium text-text transition-colors"
          >
            Refresh queue
          </button>
        </div>
        <div className="double-rule" />
      </div>

      {/* Surface Summary Panel (2px amber top rule, 2x2 on 390px) */}
      <section
        aria-label="Admin queue summary"
        className="bg-surface border border-line border-t-2 border-t-accent rounded-[3px] overflow-hidden"
      >
        <div className="px-4 py-2.5 border-b border-line flex flex-wrap items-center justify-between gap-2 text-[11px] uppercase tracking-[0.06em]">
          <span className="font-medium text-text-3">Compliance desk</span>
          <span className="font-mono text-text-2">Server-enforced admin role</span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4">
          <div className="p-3 sm:p-4 border-r border-b lg:border-b-0 border-line space-y-1.5 min-w-0">
            <p className="text-[11px] uppercase tracking-[0.06em] text-text-3 font-medium">
              Pending review
            </p>
            <p className="font-serif font-medium text-xl sm:text-3xl leading-none text-accent tabular-nums">
              {analytics?.pendingCount || 0}
            </p>
            <p className="text-[11px] text-text-2">Awaiting decision</p>
          </div>

          <div className="p-3 sm:p-4 border-b lg:border-b-0 lg:border-r border-line space-y-1.5 min-w-0">
            <p className="text-[11px] uppercase tracking-[0.06em] text-text-3 font-medium">
              Pending value
            </p>
            <p className="leading-none">
              <span className="text-xs font-mono text-text-2 mr-1">₹</span>
              <span className="font-serif font-medium text-xl sm:text-3xl text-text tabular-nums">
                {formatAmountDigits(analytics?.pendingValue || 0)}
              </span>
            </p>
            <p className="text-[11px] text-text-2">Held prior to settlement</p>
          </div>

          <div className="p-3 sm:p-4 border-r border-line space-y-1.5 min-w-0">
            <p className="text-[11px] uppercase tracking-[0.06em] text-text-3 font-medium">
              Most common rule
            </p>
            <p className="text-xs sm:text-sm font-medium text-text truncate pt-1">
              {analytics?.mostCommonRule || "None"}
            </p>
            <p className="text-[11px] text-text-2">Top triggered rule</p>
          </div>

          <div className="p-3 sm:p-4 space-y-1.5 min-w-0">
            <p className="text-[11px] uppercase tracking-[0.06em] text-text-3 font-medium">
              Decisions logged
            </p>
            <p className="font-mono text-base sm:text-xl tabular-nums font-medium flex items-baseline gap-1.5">
              <span className="text-ok">
                {analytics?.adjudicationStats?.approved || 0}
              </span>
              <span className="text-text-3 text-sm">/</span>
              <span className="text-danger">
                {analytics?.adjudicationStats?.rejected || 0}
              </span>
            </p>
            <p className="text-[11px] text-text-2">Approved / rejected</p>
          </div>
        </div>
      </section>

      {/* Rule Distribution Chart */}
      {analytics?.ruleFrequencies && (
        <section className="p-6 rounded-[4px] border border-line border-t-2 border-t-accent bg-surface space-y-3">
          <div className="space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-serif font-medium text-base text-text">
                Rule trigger counts
              </h2>
              <span className="text-[11px] text-text-3">
                Across all flagged entries
              </span>
            </div>
            <div className="double-rule" />
          </div>

          <div className="h-56 w-full pt-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={analytics.ruleFrequencies}
                margin={{ top: 8, right: 8, left: -20, bottom: 24 }}
              >
                <CartesianGrid
                  strokeDasharray="2 2"
                  stroke="#2B2B2B"
                  vertical={false}
                />
                <XAxis
                  dataKey="name"
                  stroke="#7C7C76"
                  fontSize={10}
                  tickLine={false}
                  axisLine={{ stroke: "#333333" }}
                  interval={0}
                  angle={-25}
                  textAnchor="end"
                  dy={4}
                  height={54}
                  tickFormatter={formatRuleTick}
                />
                <YAxis
                  stroke="#7C7C76"
                  fontSize={10}
                  tickLine={false}
                  axisLine={{ stroke: "#333333" }}
                  allowDecimals={false}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-surface border border-line p-2.5 rounded-[2px] text-xs space-y-0.5">
                          <p className="font-medium text-text">
                            {payload[0].payload.name}
                          </p>
                          <p className="text-text-2 font-mono tabular-nums">
                            {payload[0].value} count
                          </p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar dataKey="count" radius={[2, 2, 0, 0]} isAnimationActive={false}>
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
        <div className="space-y-2">
          <h2 className="font-serif font-medium text-lg text-text">
            Review queue
          </h2>
          <div className="double-rule" />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border border-line bg-surface p-3 rounded-[3px]">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTab("pending")}
              className={`px-3 py-1.5 rounded-[3px] border text-xs font-medium transition-colors ${
                tab === "pending"
                  ? "border-accent bg-accent text-on-accent"
                  : "border-line bg-surface-2 text-text-2 hover:text-text"
              }`}
            >
              Pending ({analytics?.pendingCount || 0})
            </button>
            <button
              type="button"
              onClick={() => setTab("resolved")}
              className={`px-3 py-1.5 rounded-[3px] border text-xs font-medium transition-colors ${
                tab === "resolved"
                  ? "border-accent bg-accent text-on-accent"
                  : "border-line bg-surface-2 text-text-2 hover:text-text"
              }`}
            >
              Resolved
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <label
              htmlFor="admin-sort"
              className="text-[11px] uppercase tracking-[0.05em] text-text-3"
            >
              Sort by
            </label>
            <select
              id="admin-sort"
              value={sortBy}
              onChange={(e: any) => setSortBy(e.target.value)}
              className="border border-line bg-surface-2 rounded-[3px] px-2.5 py-1.5 text-xs text-text focus:outline-none"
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
            className="border border-danger bg-surface-2 px-3 py-2.5 rounded-[3px] text-xs text-danger"
          >
            {actionError}
          </div>
        )}

        <div className="border border-line rounded-[3px] bg-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-line bg-surface-2 text-[11px] uppercase tracking-[0.06em] text-text-2 font-medium">
                  <th className="py-2.5 px-4">Account</th>
                  <th className="py-2.5 px-4">Transaction</th>
                  <th className="py-2.5 px-4 text-right">Amount</th>
                  <th className="py-2.5 px-4 text-right">Risk</th>
                  <th className="py-2.5 px-4">Rule triggers</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4">Action</th>
                </tr>
              </thead>
              <tbody className="ledger-ruled-rows">
                {flaggedTxs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-text-2">
                      {tab === "pending"
                        ? "No pending flagged transactions."
                        : "No resolved flagged transactions on record."}
                    </td>
                  </tr>
                ) : (
                  flaggedTxs.map((tx) => {
                    const isBusy = submittingId === tx._id;

                    return (
                      <tr
                        key={tx._id}
                        className="align-top bg-surface hover:bg-surface-2/60 transition-colors"
                      >
                        <td className="py-3 px-4 whitespace-nowrap">
                          <p className="font-medium text-text">
                            {tx.user?.name || "Unknown"}
                          </p>
                          <p className="text-[11px] text-text-2">
                            {tx.user?.email}
                          </p>
                          <p className="text-[11px] font-mono tabular-nums text-text-2 mt-0.5">
                            {tx.account?.accountNumber}
                          </p>
                        </td>

                        <td className="py-3 px-4 min-w-[180px]">
                          <p className="font-medium text-text">
                            {tx.description}
                          </p>
                          <p className="text-[11px] text-text-2 mt-0.5">
                            <span className="capitalize">{tx.category}</span>
                            {tx.recipient ? ` · To: ${tx.recipient}` : ""}
                          </p>
                          <p className="text-[11px] font-mono tabular-nums text-text-2 mt-0.5">
                            {formatDate(tx.timestamp)}
                          </p>
                        </td>

                        <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-text whitespace-nowrap">
                          {tx.type === "debit" ? "-" : "+"}
                          {formatCurrency(tx.amount)}
                        </td>

                        <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                          <span
                            className={`font-medium ${
                              tx.riskScore >= 61
                                ? "text-danger"
                                : "text-accent"
                            }`}
                          >
                            {tx.riskScore}
                          </span>
                          <RiskSegmentBar score={tx.riskScore} />
                        </td>

                        <td className="py-3 px-4 min-w-[220px] max-w-xs">
                          <ul className="space-y-1 text-[11px] text-text-2 list-disc pl-3.5">
                            {tx.flagReasons?.map((reason, rIdx) => (
                              <li key={rIdx} className="leading-snug">
                                {reason}
                              </li>
                            ))}
                          </ul>
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {tx.status === "pending" && (
                            <span className="inline-block px-2 py-0.5 rounded-[2px] border border-accent text-accent font-mono text-[10px] uppercase tracking-[0.06em]">
                              HELD
                            </span>
                          )}
                          {tx.status === "completed" && (
                            <span className="inline-block px-2 py-0.5 rounded-[2px] border border-ok text-ok font-mono text-[10px] uppercase tracking-[0.06em]">
                              SETTLED
                            </span>
                          )}
                          {tx.status === "rejected" && (
                            <span className="inline-block px-2 py-0.5 rounded-[2px] border border-danger text-danger font-mono text-[10px] uppercase tracking-[0.06em]">
                              REJECTED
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
                                className="w-full border border-line bg-surface-2 rounded-[3px] px-2.5 py-1 text-xs text-text placeholder:text-text-2/70 focus:outline-none disabled:opacity-50"
                              />
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    handleInlineAction(tx._id, "approve")
                                  }
                                  className="px-2.5 py-1 rounded-[3px] border border-ok bg-ok text-on-accent text-[11px] font-medium hover:opacity-90 disabled:opacity-50 transition-opacity"
                                >
                                  {isBusy ? "Saving..." : "Approve"}
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    handleInlineAction(tx._id, "reject")
                                  }
                                  className="px-2.5 py-1 rounded-[3px] border border-danger bg-surface hover:bg-surface-2 text-danger text-[11px] font-medium disabled:opacity-50 transition-colors"
                                >
                                  Reject
                                </button>
                              </div>
                            </div>
                          ) : (
                            <span className="text-[11px] text-text-3">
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

      {/* Audit Log */}
      <section className="space-y-3 pt-2">
        <div className="space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-serif font-medium text-lg text-text">
              Audit log
            </h2>
            <span className="text-xs text-text-3">
              Recorded admin approve and reject actions
            </span>
          </div>
          <div className="double-rule" />
        </div>

        <div className="border border-line rounded-[3px] bg-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-line bg-surface-2 text-[11px] uppercase tracking-[0.06em] text-text-2 font-medium">
                  <th className="py-2.5 px-4">Admin</th>
                  <th className="py-2.5 px-4">Action</th>
                  <th className="py-2.5 px-4">Transaction</th>
                  <th className="py-2.5 px-4">Note</th>
                  <th className="py-2.5 px-4 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="ledger-ruled-rows">
                {auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-text-2">
                      No audit log entries found.
                    </td>
                  </tr>
                ) : (
                  auditLogs.map((log) => (
                    <tr
                      key={log._id}
                      className="bg-surface hover:bg-surface-2/60 transition-colors"
                    >
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <p className="font-medium text-text">
                          {log.admin?.name || "System Admin"}
                        </p>
                        <p className="text-[11px] text-text-2">
                          {log.admin?.email}
                        </p>
                      </td>

                      <td className="py-2.5 px-4 whitespace-nowrap">
                        {log.action === "approve" ? (
                          <span className="inline-block px-2 py-0.5 rounded-[2px] border border-ok text-ok font-mono text-[10px] uppercase tracking-[0.06em]">
                            APPROVED
                          </span>
                        ) : (
                          <span className="inline-block px-2 py-0.5 rounded-[2px] border border-danger text-danger font-mono text-[10px] uppercase tracking-[0.06em]">
                            REJECTED
                          </span>
                        )}
                      </td>

                      <td className="py-2.5 px-4 min-w-[160px]">
                        <p className="text-text">
                          {log.transaction?.description || "Transaction"}
                        </p>
                        {log.transaction?.amount && (
                          <p className="font-mono tabular-nums text-[11px] text-text-2">
                            {formatCurrency(log.transaction.amount)} (
                            {log.transaction.type})
                          </p>
                        )}
                      </td>

                      <td className="py-2.5 px-4 text-text-2 min-w-[200px] max-w-sm">
                        {log.note || "No note"}
                      </td>

                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-text-2 whitespace-nowrap">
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
