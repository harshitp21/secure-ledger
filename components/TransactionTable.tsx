"use client";

import { useState } from "react";
import { formatCurrency, formatDate } from "@/lib/utils";

interface TransactionItem {
  _id: string;
  type: "credit" | "debit";
  amount: number;
  category: string;
  description: string;
  recipient?: string;
  riskScore: number;
  flagReasons: string[];
  status: "completed" | "pending" | "rejected";
  timestamp: string;
}

interface TransactionTableProps {
  transactions: TransactionItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  onPageChange: (page: number) => void;
  filters: {
    category: string;
    type: string;
    status: string;
    search: string;
  };
  setFilters: React.Dispatch<
    React.SetStateAction<{
      category: string;
      type: string;
      status: string;
      search: string;
    }>
  >;
}

export default function TransactionTable({
  transactions,
  pagination,
  onPageChange,
  filters,
  setFilters,
}: TransactionTableProps) {
  const [selectedTx, setSelectedTx] = useState<TransactionItem | null>(null);

  return (
    <div className="space-y-3">
      {/* Filters Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border border-line bg-surface p-3 rounded-[3px]">
        <input
          type="text"
          aria-label="Search transactions"
          placeholder="Search description or recipient..."
          value={filters.search}
          onChange={(e) =>
            setFilters((prev) => ({ ...prev, search: e.target.value }))
          }
          className="w-full sm:w-64 border border-line bg-surface-2 rounded-[3px] px-3 py-1.5 text-xs text-text placeholder:text-text-2/70 focus:outline-none"
        />

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by type"
            value={filters.type}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, type: e.target.value }))
            }
            className="border border-line bg-surface-2 rounded-[3px] px-2.5 py-1.5 text-xs text-text focus:outline-none"
          >
            <option value="all">All types</option>
            <option value="debit">Debits</option>
            <option value="credit">Credits</option>
          </select>

          <select
            aria-label="Filter by category"
            value={filters.category}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, category: e.target.value }))
            }
            className="border border-line bg-surface-2 rounded-[3px] px-2.5 py-1.5 text-xs text-text focus:outline-none"
          >
            <option value="all">All categories</option>
            <option value="food">Food</option>
            <option value="shopping">Shopping</option>
            <option value="transfer">Transfer</option>
            <option value="rent">Rent</option>
            <option value="utilities">Utilities</option>
            <option value="entertainment">Entertainment</option>
            <option value="salary">Salary</option>
            <option value="investment">Investment</option>
            <option value="other">Other</option>
          </select>

          <select
            aria-label="Filter by status"
            value={filters.status}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, status: e.target.value }))
            }
            className="border border-line bg-surface-2 rounded-[3px] px-2.5 py-1.5 text-xs text-text focus:outline-none"
          >
            <option value="all">All statuses</option>
            <option value="completed">Settled</option>
            <option value="pending">Held for review</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      {/* Ruled Statement Table */}
      <div className="border border-line border-t-2 border-t-accent rounded-[4px] bg-surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-line bg-surface-2 text-[11px] uppercase tracking-[0.06em] text-text-2 font-medium">
                <th className="py-2.5 px-4">Date</th>
                <th className="py-2.5 px-4">Description</th>
                <th className="py-2.5 px-4">Category</th>
                <th className="py-2.5 px-4 text-right">Amount</th>
                <th className="py-2.5 px-4 text-right">Risk</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="ledger-ruled-rows">
              {transactions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-text-2">
                    No transactions match the selected filters.
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => {
                  const isDebit = tx.type === "debit";

                  return (
                    <tr
                      key={tx._id}
                      className="bg-surface hover:bg-surface-2 transition-colors"
                    >
                      <td className="py-3.5 px-4 font-mono tabular-nums text-text-2 whitespace-nowrap">
                        {formatDate(tx.timestamp)}
                      </td>

                      <td className="py-3.5 px-4">
                        <p className="font-medium text-text">{tx.description}</p>
                        {tx.recipient && (
                          <p className="text-[11px] text-text-2">
                            To: {tx.recipient}
                          </p>
                        )}
                      </td>

                      <td className="py-3.5 px-4 capitalize text-text-2 whitespace-nowrap">
                        {tx.category}
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-medium text-text whitespace-nowrap">
                        {isDebit ? "-" : "+"}
                        {formatCurrency(tx.amount)}
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                        <span
                          className={
                            tx.riskScore >= 50
                              ? "text-danger font-medium"
                              : tx.riskScore >= 25
                              ? "text-accent font-medium"
                              : "text-text-2"
                          }
                        >
                          {tx.riskScore}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {tx.status === "completed" && (
                          <span className="inline-block px-2 py-0.5 rounded-[2px] border border-ok text-ok font-mono text-[10px] uppercase tracking-[0.06em]">
                            SETTLED
                          </span>
                        )}
                        {tx.status === "pending" && (
                          <span className="inline-block px-2 py-0.5 rounded-[2px] border border-accent text-accent font-mono text-[10px] uppercase tracking-[0.06em]">
                            HELD
                          </span>
                        )}
                        {tx.status === "rejected" && (
                          <span className="inline-block px-2 py-0.5 rounded-[2px] border border-danger text-danger font-mono text-[10px] uppercase tracking-[0.06em]">
                            REJECTED
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedTx(tx)}
                          className="text-accent hover:underline underline-offset-2 font-medium"
                        >
                          Inspect
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-2.5 bg-surface-2 border-t border-line text-xs text-text-2">
            <span className="font-mono tabular-nums">
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} entries)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => onPageChange(pagination.page - 1)}
                className="px-2.5 py-1 rounded-[3px] border border-line bg-surface disabled:opacity-40 hover:bg-bg text-text transition-colors"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => onPageChange(pagination.page + 1)}
                className="px-2.5 py-1 rounded-[3px] border border-line bg-surface disabled:opacity-40 hover:bg-bg text-text transition-colors"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Transaction Screening Detail Modal */}
      {selectedTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-bg/80">
          <div className="w-full max-w-md bg-surface border border-line border-t-2 border-t-accent rounded-[3px] p-5 sm:p-6 space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="font-serif font-medium text-base text-text">
                  Transaction screening details
                </h3>
                <button
                  type="button"
                  onClick={() => setSelectedTx(null)}
                  className="text-xs text-accent hover:underline underline-offset-2"
                >
                  Close
                </button>
              </div>
              <div className="double-rule" />
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between gap-4 py-1.5 border-b border-line">
                <span className="uppercase tracking-[0.05em] text-[11px] text-text-3">
                  Description
                </span>
                <span className="font-medium text-text text-right">
                  {selectedTx.description}
                </span>
              </div>
              {selectedTx.recipient && (
                <div className="flex justify-between gap-4 py-1.5 border-b border-line">
                  <span className="uppercase tracking-[0.05em] text-[11px] text-text-3">
                    Recipient
                  </span>
                  <span className="text-text text-right">
                    {selectedTx.recipient}
                  </span>
                </div>
              )}
              <div className="flex justify-between gap-4 py-1.5 border-b border-line">
                <span className="uppercase tracking-[0.05em] text-[11px] text-text-3">
                  Amount
                </span>
                <span className="font-mono tabular-nums font-medium text-text">
                  {formatCurrency(selectedTx.amount)} ({selectedTx.type})
                </span>
              </div>
              <div className="flex justify-between gap-4 py-1.5 border-b border-line">
                <span className="uppercase tracking-[0.05em] text-[11px] text-text-3">
                  Risk score
                </span>
                <span
                  className={`font-mono tabular-nums font-medium ${
                    selectedTx.riskScore >= 50
                      ? "text-danger"
                      : selectedTx.riskScore >= 25
                      ? "text-accent"
                      : "text-ok"
                  }`}
                >
                  {selectedTx.riskScore} / 100
                </span>
              </div>
              <div className="flex justify-between items-center gap-4 py-1.5 border-b border-line">
                <span className="uppercase tracking-[0.05em] text-[11px] text-text-3">
                  Status
                </span>
                <span
                  className={`px-2 py-0.5 rounded-[2px] border font-mono text-[10px] uppercase tracking-[0.06em] ${
                    selectedTx.status === "completed"
                      ? "border-ok text-ok"
                      : selectedTx.status === "pending"
                      ? "border-accent text-accent"
                      : "border-danger text-danger"
                  }`}
                >
                  {selectedTx.status === "completed"
                    ? "SETTLED"
                    : selectedTx.status === "pending"
                    ? "HELD FOR REVIEW"
                    : "REJECTED"}
                </span>
              </div>
              <div className="flex justify-between gap-4 py-1.5 border-b border-line">
                <span className="uppercase tracking-[0.05em] text-[11px] text-text-3">
                  Date
                </span>
                <span className="font-mono tabular-nums text-text-2">
                  {formatDate(selectedTx.timestamp)}
                </span>
              </div>

              <div className="pt-2 space-y-1.5">
                <span className="uppercase tracking-[0.05em] text-[11px] font-medium text-text-3 block">
                  Triggered rules
                </span>
                {selectedTx.flagReasons && selectedTx.flagReasons.length > 0 ? (
                  <ul className="space-y-1.5">
                    {selectedTx.flagReasons.map((reason, idx) => (
                      <li
                        key={idx}
                        className="p-2.5 rounded-[2px] bg-surface-2 border border-line text-text text-xs leading-relaxed"
                      >
                        {reason}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-text-2 text-xs">
                    No fraud rules triggered on this entry.
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedTx(null)}
              className="w-full py-2 rounded-[3px] border border-line bg-surface-2 hover:bg-bg text-xs font-medium text-text transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
