"use client";

import { useState } from "react";
import { formatCurrency } from "@/lib/utils";

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  currentBalance: number;
}

export default function TransactionModal({
  isOpen,
  onClose,
  onSuccess,
  currentBalance,
}: TransactionModalProps) {
  const [type, setType] = useState<"debit" | "credit">("debit");
  const [amount, setAmount] = useState<string>("");
  const [category, setCategory] = useState<string>("food");
  const [description, setDescription] = useState<string>("");
  const [recipient, setRecipient] = useState<string>("");
  const [simulatedTimestamp, setSimulatedTimestamp] = useState<string>("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [evaluationResult, setEvaluationResult] = useState<any>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    setEvaluationResult(null);

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setError("Please enter a valid positive amount");
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          amount: numAmount,
          category,
          description: description.trim(),
          recipient: recipient.trim() || undefined,
          simulatedTimestamp: simulatedTimestamp || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to process transaction");
        setLoading(false);
        return;
      }

      setEvaluationResult(data);
      setLoading(false);
      onSuccess();
    } catch {
      setError("Network error processing transaction");
      setLoading(false);
    }
  };

  const applyPreset = (preset: {
    type: "debit" | "credit";
    amount: number;
    category: string;
    description: string;
    recipient?: string;
    oddHours?: boolean;
  }) => {
    setType(preset.type);
    setAmount(preset.amount.toString());
    setCategory(preset.category);
    setDescription(preset.description);
    setRecipient(preset.recipient || "");

    if (preset.oddHours) {
      const d = new Date();
      d.setHours(3, 15, 0, 0);
      setSimulatedTimestamp(d.toISOString());
    } else {
      setSimulatedTimestamp("");
    }
    setError(null);
    setEvaluationResult(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-bg/80">
      <div className="relative w-full max-w-lg bg-surface border border-line border-t-2 border-t-accent rounded-[3px] p-4 sm:p-6 max-h-[90vh] flex flex-col">
        {/* Modal Header */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="font-serif font-medium text-base text-text">
              Record transaction
            </h3>
            <button
              type="button"
              onClick={onClose}
              className="text-xs text-accent hover:underline underline-offset-2"
            >
              Close
            </button>
          </div>
          <div className="double-rule" />
        </div>

        {/* Modal Body */}
        <div className="overflow-y-auto flex-1 py-4 space-y-4 pr-1">
          {/* Fraud Presets */}
          <div className="p-3 rounded-[3px] bg-surface-2 border border-line space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-text-2">
              <span className="font-medium text-text uppercase tracking-[0.06em]">
                Fraud presets
              </span>
              <span>Select to populate form</span>
            </div>
            <div className="flex flex-wrap gap-1.5 text-xs">
              <button
                type="button"
                onClick={() =>
                  applyPreset({
                    type: "debit",
                    amount: 1450,
                    category: "food",
                    description: "Organic Groceries",
                    recipient: "Supermarket",
                  })
                }
                className="px-2.5 py-1 rounded-[3px] border border-line bg-surface hover:bg-bg text-text text-xs transition-colors"
              >
                Normal grocery (₹1,450)
              </button>

              <button
                type="button"
                onClick={() =>
                  applyPreset({
                    type: "debit",
                    amount: 120000,
                    category: "shopping",
                    description: "Luxury Jewelry Purchase",
                    recipient: "Tanishq Gems",
                  })
                }
                className="px-2.5 py-1 rounded-[3px] border border-line bg-surface hover:bg-bg text-text text-xs transition-colors"
              >
                High amount (₹1,20,000)
              </button>

              <button
                type="button"
                onClick={() =>
                  applyPreset({
                    type: "debit",
                    amount: 38000,
                    category: "transfer",
                    description: "High-value outward wire",
                    recipient: "Global Crypto Exchange LLC",
                  })
                }
                className="px-2.5 py-1 rounded-[3px] border border-line bg-surface hover:bg-bg text-text text-xs transition-colors"
              >
                New recipient (₹38,000)
              </button>

              <button
                type="button"
                onClick={() =>
                  applyPreset({
                    type: "debit",
                    amount: 28000,
                    category: "transfer",
                    description: "Nocturnal ATM Cashout",
                    recipient: "QuickCash Terminal",
                    oddHours: true,
                  })
                }
                className="px-2.5 py-1 rounded-[3px] border border-line bg-surface hover:bg-bg text-text text-xs transition-colors"
              >
                Odd hours 03:15 AM (₹28,000)
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3 rounded-[3px] border border-danger bg-surface-2 text-danger text-xs"
            >
              {error}
            </div>
          )}

          {evaluationResult && (
            <div
              className={`p-4 rounded-[3px] border space-y-3 bg-bg ${
                evaluationResult.isFlagged ? "border-accent" : "border-ok"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`px-2 py-0.5 rounded-[2px] border font-mono text-[10px] uppercase tracking-[0.06em] font-medium ${
                    evaluationResult.isFlagged
                      ? "border-accent text-accent"
                      : "border-ok text-ok"
                  }`}
                >
                  {evaluationResult.isFlagged ? "HELD FOR REVIEW" : "SETTLED"}
                </span>
                <span className="text-xs font-mono tabular-nums text-text font-medium">
                  Risk score: {evaluationResult.riskScore} / 100
                </span>
              </div>

              <p className="text-xs text-text-2 leading-relaxed">
                {evaluationResult.message}
              </p>

              {evaluationResult.flagReasons?.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-line">
                  <span className="text-[11px] font-medium text-text-3 uppercase tracking-[0.06em]">
                    Triggered rules
                  </span>
                  <ul className="space-y-1">
                    {evaluationResult.flagReasons.map(
                      (reason: string, i: number) => (
                        <li
                          key={i}
                          className="text-xs text-text bg-surface p-2 rounded-[2px] border border-line"
                        >
                          {reason}
                        </li>
                      )
                    )}
                  </ul>
                </div>
              )}

              <button
                type="button"
                onClick={onClose}
                className="w-full py-2 rounded-[3px] border border-line bg-surface hover:bg-surface-2 text-xs font-medium text-text transition-colors"
              >
                Close
              </button>
            </div>
          )}

          {!evaluationResult && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setType("debit")}
                  className={`py-2 text-xs font-medium rounded-[3px] border transition-colors ${
                    type === "debit"
                      ? "border-accent bg-surface-2 text-text"
                      : "border-line bg-bg text-text-2 hover:text-text"
                  }`}
                >
                  Debit (Expense / Transfer)
                </button>
                <button
                  type="button"
                  onClick={() => setType("credit")}
                  className={`py-2 text-xs font-medium rounded-[3px] border transition-colors ${
                    type === "credit"
                      ? "border-accent bg-surface-2 text-text"
                      : "border-line bg-bg text-text-2 hover:text-text"
                  }`}
                >
                  Credit (Income / Deposit)
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="tx-amount"
                    className="block text-[11px] uppercase tracking-[0.06em] font-medium text-text-3 mb-1.5"
                  >
                    Amount (₹)
                  </label>
                  <input
                    id="tx-amount"
                    type="number"
                    min="1"
                    step="any"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="e.g. 2500"
                    className="w-full border border-line bg-surface-2 rounded-[3px] px-3 py-2 text-sm font-mono tabular-nums text-text placeholder:text-text-2/70 focus:outline-none"
                  />
                  {type === "debit" && (
                    <span className="text-[11px] font-mono tabular-nums text-text-3 mt-1 block">
                      Balance: {formatCurrency(currentBalance)}
                    </span>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="tx-category"
                    className="block text-[11px] uppercase tracking-[0.06em] font-medium text-text-3 mb-1.5"
                  >
                    Category
                  </label>
                  <select
                    id="tx-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full border border-line bg-surface-2 rounded-[3px] px-3 py-2 text-sm text-text focus:outline-none"
                  >
                    <option value="food">Food & Dining</option>
                    <option value="shopping">Shopping</option>
                    <option value="transfer">Transfer & Wire</option>
                    <option value="rent">Rent & Housing</option>
                    <option value="utilities">Bills & Utilities</option>
                    <option value="entertainment">Entertainment</option>
                    <option value="salary">Salary & Wages</option>
                    <option value="investment">Investments</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="tx-recipient"
                  className="block text-[11px] uppercase tracking-[0.06em] font-medium text-text-3 mb-1.5"
                >
                  Recipient / Merchant (Optional)
                </label>
                <input
                  id="tx-recipient"
                  type="text"
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                  placeholder="e.g. Amazon, Landlord, CryptoNova LLC"
                  className="w-full border border-line bg-surface-2 rounded-[3px] px-3 py-2 text-sm text-text placeholder:text-text-2/70 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="tx-description"
                  className="block text-[11px] uppercase tracking-[0.06em] font-medium text-text-3 mb-1.5"
                >
                  Description
                </label>
                <input
                  id="tx-description"
                  type="text"
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. Grocery restock at Nature's Basket"
                  className="w-full border border-line bg-surface-2 rounded-[3px] px-3 py-2 text-sm text-text placeholder:text-text-2/70 focus:outline-none"
                />
              </div>

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 rounded-[3px] border border-accent bg-accent text-on-accent hover:opacity-90 disabled:opacity-50 text-sm font-medium transition-opacity"
                >
                  {loading ? "Screening transaction..." : "Submit and screen"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
