"use client";

import { useEffect, useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { formatCurrency } from "@/lib/utils";
import SpendingBreakdownChart from "@/components/SpendingBreakdownChart";
import TransactionTrendChart from "@/components/TransactionTrendChart";
import TransactionTable from "@/components/TransactionTable";
import TransactionModal from "@/components/TransactionModal";

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [account, setAccount] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 15,
    total: 0,
    totalPages: 1,
  });

  const [filters, setFilters] = useState({
    category: "all",
    type: "all",
    status: "all",
    search: "",
  });

  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, router]);

  const fetchAccount = useCallback(async () => {
    try {
      const res = await fetch("/api/account");
      if (res.ok) {
        const data = await res.json();
        setAccount(data.account);
      }
    } catch (err) {
      console.error("Failed to fetch account info:", err);
    }
  }, []);

  const fetchTransactions = useCallback(async () => {
    try {
      const query = new URLSearchParams();
      query.set("page", pagination.page.toString());
      query.set("limit", pagination.limit.toString());
      if (filters.category !== "all") query.set("category", filters.category);
      if (filters.type !== "all") query.set("type", filters.type);
      if (filters.status !== "all") query.set("status", filters.status);
      if (filters.search) query.set("search", filters.search);

      const res = await fetch(`/api/transactions?${query.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setTransactions(data.transactions);
        setPagination(data.pagination);
      }
    } catch (err) {
      console.error("Failed to fetch transactions:", err);
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, filters]);

  useEffect(() => {
    if (session?.user) {
      fetchAccount();
      fetchTransactions();
    }
  }, [session, fetchAccount, fetchTransactions]);

  const handleRefresh = () => {
    fetchAccount();
    fetchTransactions();
  };

  const handlePageChange = (newPage: number) => {
    setPagination((prev) => ({ ...prev, page: newPage }));
  };

  if (status === "loading" || (loading && !account)) {
    return (
      <div className="py-12 text-sm text-ink-2 font-mono">
        Loading account ledger...
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-line">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-ink tracking-tight">
            Account ledger
          </h1>
          <p className="text-xs text-ink-2 mt-1">
            Balance summary, category distribution, and screened transaction statement.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            className="px-3 py-1.5 rounded-[3px] border border-line bg-paper hover:bg-paper-2 text-xs font-medium text-ink transition-colors"
          >
            Refresh
          </button>

          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="px-3.5 py-1.5 rounded-[3px] border border-accent bg-accent text-[#F4F6F3] hover:opacity-95 text-xs font-medium transition-opacity"
          >
            New transaction
          </button>
        </div>
      </div>

      {/* Pending Review Notice */}
      {account?.pendingCount > 0 && (
        <div className="border border-warn bg-paper-2/60 rounded-[3px] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-warn uppercase tracking-wider">
              Pending review hold
            </p>
            <p className="text-xs text-ink">
              <span className="font-mono tabular-nums font-semibold">
                {account.pendingCount}
              </span>{" "}
              flagged transaction(s) totaling{" "}
              <span className="font-mono tabular-nums font-semibold">
                {formatCurrency(account.pendingDebitTotal)}
              </span>{" "}
              are awaiting admin review and have not been deducted from your ledger balance.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setFilters((prev) => ({ ...prev, status: "pending" }))}
            className="px-3 py-1.5 rounded-[3px] border border-warn bg-paper hover:bg-paper-2 text-warn text-xs font-medium shrink-0 transition-colors"
          >
            Filter pending
          </button>
        </div>
      )}

      {/* Account Summary Strip */}
      <section
        aria-label="Account summary"
        className="border-t border-l border-line rounded-[3px] bg-paper grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="p-4 border-r border-b border-line space-y-1">
          <p className="text-[11px] uppercase tracking-[0.06em] text-ink-2 font-medium">
            Ledger balance
          </p>
          <p className="text-xl font-mono tabular-nums font-semibold text-ink">
            {formatCurrency(account?.balance || 0)}
          </p>
          <p className="text-[11px] text-ink-2 font-mono tabular-nums">
            {account?.accountNumber || "SL-0000-0000"} ·{" "}
            <span className="font-sans capitalize">
              {account?.accountType || "savings"}
            </span>
          </p>
        </div>

        <div className="p-4 border-r border-b border-line space-y-1">
          <p className="text-[11px] uppercase tracking-[0.06em] text-ink-2 font-medium">
            Available balance
          </p>
          <p className="text-xl font-mono tabular-nums font-semibold text-accent">
            {formatCurrency(account?.availableBalance || 0)}
          </p>
          <p className="text-[11px] text-ink-2">
            {account?.pendingCount > 0 ? (
              <>
                <span className="font-mono tabular-nums">
                  {formatCurrency(account.pendingDebitTotal)}
                </span>{" "}
                held pending
              </>
            ) : (
              "No pending debit holds"
            )}
          </p>
        </div>

        <div className="p-4 border-r border-b border-line space-y-1">
          <p className="text-[11px] uppercase tracking-[0.06em] text-ink-2 font-medium">
            Total inflows
          </p>
          <p className="text-xl font-mono tabular-nums font-semibold text-ink">
            {formatCurrency(account?.totalCredited || 0)}
          </p>
          <p className="text-[11px] text-ink-2">Completed credits</p>
        </div>

        <div className="p-4 border-r border-b border-line space-y-1">
          <p className="text-[11px] uppercase tracking-[0.06em] text-ink-2 font-medium">
            Total outflows
          </p>
          <p className="text-xl font-mono tabular-nums font-semibold text-ink">
            {formatCurrency(account?.totalDebited || 0)}
          </p>
          <p className="text-[11px] text-ink-2">Completed debits</p>
        </div>
      </section>

      {/* Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-5 rounded-[3px] border border-line bg-paper space-y-3">
          <div className="pb-2 border-b border-line">
            <h2 className="font-serif text-base font-semibold text-ink">
              Spending by category
            </h2>
          </div>
          <SpendingBreakdownChart transactions={transactions} />
        </div>

        <div className="p-5 rounded-[3px] border border-line bg-paper space-y-3">
          <div className="pb-2 border-b border-line">
            <h2 className="font-serif text-base font-semibold text-ink">
              Transaction volume
            </h2>
          </div>
          <TransactionTrendChart transactions={transactions} />
        </div>
      </div>

      {/* Transaction Statement */}
      <section className="space-y-3 pt-1">
        <div>
          <h2 className="font-serif text-lg font-semibold text-ink">
            Transaction statement
          </h2>
          <p className="text-xs text-ink-2">
            Append-only ledger entries with computed fraud risk scores.
          </p>
        </div>

        <TransactionTable
          transactions={transactions}
          pagination={pagination}
          onPageChange={handlePageChange}
          filters={filters}
          setFilters={setFilters}
        />
      </section>

      {/* New Transaction Modal */}
      <TransactionModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {
          handleRefresh();
        }}
        currentBalance={account?.balance || 0}
      />
    </div>
  );
}
