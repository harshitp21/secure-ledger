"use client";

import { useMemo } from "react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { formatCurrency } from "@/lib/utils";

interface TransactionItem {
  type: string;
  amount: number;
  category: string;
  status: string;
}

interface SpendingBreakdownProps {
  transactions: TransactionItem[];
}

// Bloomberg palette: amber, warm gray, muted green, muted terracotta
const CATEGORY_COLORS: Record<string, string> = {
  food: "#C79B3B",          // amber
  rent: "#6B9474",          // muted green
  shopping: "#A8A8A3",      // warm gray
  transfer: "#B85C4A",      // muted terracotta
  utilities: "#7C7C76",     // muted stone
  entertainment: "#8E8E88", // neutral warm gray
  salary: "#52755A",        // deep muted green
  investment: "#4B4B47",    // dark warm gray
  other: "#666660",         // mid warm gray
};

export default function SpendingBreakdownChart({
  transactions,
}: SpendingBreakdownProps) {
  const data = useMemo(() => {
    const expenseTxns = transactions.filter((t) => t.type === "debit");
    const categoryTotals: Record<string, number> = {};

    expenseTxns.forEach((tx) => {
      categoryTotals[tx.category] =
        (categoryTotals[tx.category] || 0) + tx.amount;
    });

    return Object.entries(categoryTotals)
      .map(([category, value]) => ({
        name: category.charAt(0).toUpperCase() + category.slice(1),
        value,
        color: CATEGORY_COLORS[category] || "#A8A8A3",
      }))
      .sort((a, b) => b.value - a.value);
  }, [transactions]);

  const totalSpent = useMemo(
    () => data.reduce((sum, item) => sum + item.value, 0),
    [data]
  );

  if (data.length === 0) {
    return (
      <div className="h-64 flex flex-col items-center justify-center text-text-2 text-xs">
        <p>No debit entries to summarize.</p>
      </div>
    );
  }

  return (
    <div className="w-full h-80 flex flex-col justify-between">
      <div className="space-y-1.5 mb-1">
        <div className="flex items-baseline justify-between">
          <span className="text-[11px] uppercase tracking-[0.06em] text-text-3">
            Total debits shown
          </span>
          <span className="text-sm font-mono tabular-nums font-medium text-text">
            {formatCurrency(totalSpent)}
          </span>
        </div>
        <div className="double-rule" />
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const item = payload[0].payload;
                  const percentage =
                    totalSpent > 0
                      ? ((item.value / totalSpent) * 100).toFixed(1)
                      : "0";
                  return (
                    <div className="bg-surface border border-line p-2.5 rounded-[2px] text-xs space-y-0.5">
                      <p className="font-medium text-text">{item.name}</p>
                      <p className="text-text font-mono tabular-nums">
                        {formatCurrency(item.value)}
                      </p>
                      <p className="text-[11px] font-mono tabular-nums text-text-2">
                        {percentage}% of debits
                      </p>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Pie
              data={data}
              cx="50%"
              cy="46%"
              innerRadius={46}
              outerRadius={70}
              paddingAngle={2}
              dataKey="value"
              isAnimationActive={false}
            >
              {data.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={entry.color}
                  stroke="#1E1E1E"
                  strokeWidth={1.5}
                />
              ))}
            </Pie>
            <Legend
              verticalAlign="bottom"
              height={36}
              iconType="square"
              iconSize={8}
              formatter={(value) => (
                <span className="text-[11px] text-text-2">{value}</span>
              )}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
