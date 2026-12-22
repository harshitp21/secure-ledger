"use client";

import { useEffect, useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { formatCurrency } from "@/lib/utils";
import SpendingBreakdownChart from "@/components/SpendingBreakdownChart";
import TransactionTrendChart from "@/components/TransactionTrendChart";
import TransactionTable from "@/components/TransactionTable";
import TransactionModal from "@/components/TransactionModal";

function formatAmountDigits(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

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
      <div className="py-12 text-sm text-text-2 font-mono">
        Loading account ledger...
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
              Account ledger
            </h1>
            <p className="text-xs text-text-2 mt-1">
              Balance summary, spending breakdown, and screened statement entries.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRefresh}
              className="h-10 px-4 inline-flex items-center rounded-[4px] border border-line bg-transparent hover:bg-surface-2 hover:border-text-3 text-xs font-medium text-text transition-colors"
            >
              Refresh
            </button>

            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="h-10 px-4 inline-flex items-center rounded-[4px] border border-accent bg-accent text-on-accent hover:opacity-90 text-xs font-medium transition-opacity"
            >
              New transaction
            </button>
          </div>
        </div>
        <div className="double-rule" />
      </div>

      {/* Surface Summary Panel (2px amber top rule) */}
      <section
        aria-label="Account summary"
        className="bg-surface border border-line border-t-2 border-t-accent rounded-[3px] overflow-hidden"
      >
        <div className="px-4 py-2.5 border-b border-line flex flex-wrap items-center justify-between gap-2 text-[11px] uppercase tracking-[0.06em]">
          <span className="font-medium text-text-3">
            {account?.accountType || "savings"} account
          </span>
          <span className="font-mono tabular-nums text-text-2">
            {account?.accountNumber || "SL-0000-0000"}
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4">
          <div className="p-3 sm:p-4 border-r border-b lg:border-b-0 border-line space-y-1.5 min-w-0">
            <p className="text-[11px] uppercase tracking-[0.06em] text-text-3 font-medium">
              Ledger balance
            </p>
            <p className="leading-none">
              <span className="text-xs font-mono text-text-2 mr-1">₹</span>
              <span className="font-serif font-medium text-xl sm:text-3xl text-accent tabular-nums">
                {formatAmountDigits(account?.balance || 0)}
              </span>
            </p>
            <p className="text-[11px] text-text-2">Posted settlement total</p>
          </div>

          <div className="p-3 sm:p-4 border-b lg:border-b-0 lg:border-r border-line space-y-1.5 min-w-0">
            <p className="text-[11px] uppercase tracking-[0.06em] text-text-3 font-medium">
              Available balance
            </p>
            <p className="font-mono text-base sm:text-xl tabular-nums font-medium text-text">
              {formatCurrency(account?.availableBalance || 0)}
            </p>
            <p className="text-[11px] text-text-2">
              {account?.pendingCount > 0 ? (
                <>
                  <span className="font-mono tabular-nums text-accent">
                    {formatCurrency(account.pendingDebitTotal)}
                  </span>{" "}
                  held
                </>
              ) : (
                "No pending holds"
              )}
            </p>
          </div>

          <div className="p-3 sm:p-4 border-r border-line space-y-1.5 min-w-0">
            <p className="text-[11px] uppercase tracking-[0.06em] text-text-3 font-medium">
              Total inflows
            </p>
            <p className="font-mono text-base sm:text-xl tabular-nums font-medium text-text">
              {formatCurrency(account?.totalCredited || 0)}
            </p>
            <p className="text-[11px] text-text-2">Settled credits</p>
          </div>

          <div className="p-3 sm:p-4 space-y-1.5 min-w-0">
            <p className="text-[11px] uppercase tracking-[0.06em] text-text-3 font-medium">
              Total outflows
            </p>
            <p className="font-mono text-base sm:text-xl tabular-nums font-medium text-text">
              {formatCurrency(account?.totalDebited || 0)}
            </p>
            <p className="text-[11px] text-text-2">Settled debits</p>
          </div>
        </div>
      </section>

      {/* Pending Alert Notice (3px amber left border) */}
      {account?.pendingCount > 0 && (
        <div className="bg-surface border border-line border-l-[3px] border-l-accent rounded-[3px] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-[11px] font-mono uppercase tracking-[0.06em] text-accent font-medium">
              Held for review
            </p>
            <p className="text-xs text-text">
              <span className="font-mono tabular-nums font-medium">
                {account.pendingCount}
              </span>{" "}
              flagged entry/entries totaling{" "}
              <span className="font-mono tabular-nums font-medium">
                {formatCurrency(account.pendingDebitTotal)}
              </span>{" "}
              are awaiting admin review and have not been deducted from your
              ledger balance.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setFilters((prev) => ({ ...prev, status: "pending" }))
            }
            className="px-3 py-1.5 rounded-[3px] border border-accent bg-surface hover:bg-surface-2 text-accent text-xs font-medium shrink-0 transition-colors"
          >
            Filter held entries
          </button>
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="p-6 rounded-[4px] border border-line border-t-2 border-t-accent bg-surface space-y-3">
          <div className="space-y-2">
            <h2 className="font-serif font-medium text-base text-text">
              Spending by category
            </h2>
            <div className="double-rule" />
          </div>
          <SpendingBreakdownChart transactions={transactions} />
        </section>

        <section className="p-6 rounded-[4px] border border-line border-t-2 border-t-accent bg-surface space-y-3">
          <div className="space-y-2">
            <h2 className="font-serif font-medium text-base text-text">
              Transaction volume
            </h2>
            <div className="double-rule" />
          </div>
          <TransactionTrendChart transactions={transactions} />
        </section>
      </div>

      {/* Statement Table */}
      <section className="space-y-3">
        <div className="space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-serif font-medium text-lg text-text">
              Transaction statement
            </h2>
            <span className="text-xs text-text-3">
              Append-only entries with computed risk scores
            </span>
          </div>
          <div className="double-rule" />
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
