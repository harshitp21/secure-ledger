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

const CATEGORY_COLORS: Record<string, string> = {
  food: "#1F5F4A",
  rent: "#14201B",
  shopping: "#4D5B54",
  transfer: "#A8641A",
  utilities: "#6F8077",
  entertainment: "#96A39B",
  salary: "#3A725E",
  investment: "#2B463B",
  other: "#A32A2A",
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
        color: CATEGORY_COLORS[category] || "#4D5B54",
      }))
      .sort((a, b) => b.value - a.value);
  }, [transactions]);

  const totalSpent = useMemo(
    () => data.reduce((sum, item) => sum + item.value, 0),
    [data]
  );

  if (data.length === 0) {
    return (
      <div className="h-64 flex flex-col items-center justify-center text-ink-2 text-xs">
        <p>No debit entries to summarize.</p>
      </div>
    );
  }

  return (
    <div className="w-full h-80 flex flex-col justify-between">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-ink-2">Total debits shown</span>
        <span className="text-sm font-mono tabular-nums font-semibold text-ink">
          {formatCurrency(totalSpent)}
        </span>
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
                    <div className="bg-paper border border-line p-2.5 rounded-[3px] text-xs space-y-0.5">
                      <p className="font-medium text-ink">{item.name}</p>
                      <p className="text-ink font-mono tabular-nums">
                        {formatCurrency(item.value)}
                      </p>
                      <p className="text-[11px] font-mono tabular-nums text-ink-2">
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
            >
              {data.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={entry.color}
                  stroke="#F4F6F3"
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
                <span className="text-[11px] text-ink-2">{value}</span>
              )}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
