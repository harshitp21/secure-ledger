"use client";

import { useMemo } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { formatCurrency } from "@/lib/utils";

interface TransactionItem {
  type: string;
  amount: number;
  status: string;
  timestamp: string | Date;
}

interface TrendChartProps {
  transactions: TransactionItem[];
}

export default function TransactionTrendChart({ transactions }: TrendChartProps) {
  const chartData = useMemo(() => {
    if (!transactions.length) return [];

    const sorted = [...transactions].sort(
      (a, b) =>
        new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );

    const dateMap: Record<
      string,
      { date: string; debits: number; credits: number }
    > = {};

    sorted.forEach((tx) => {
      const d = new Date(tx.timestamp);
      const dateKey = d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });

      if (!dateMap[dateKey]) {
        dateMap[dateKey] = { date: dateKey, debits: 0, credits: 0 };
      }

      if (tx.type === "debit") {
        dateMap[dateKey].debits += tx.amount;
      } else {
        dateMap[dateKey].credits += tx.amount;
      }
    });

    return Object.values(dateMap);
  }, [transactions]);

  if (chartData.length === 0) {
    return (
      <div className="h-64 flex flex-col items-center justify-center text-text-2 text-xs">
        <p>No historical transactions yet.</p>
      </div>
    );
  }

  return (
    <div className="w-full h-80 flex flex-col justify-between">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] uppercase tracking-[0.06em] text-text-3">
          Daily activity
        </span>
        <div className="flex items-center gap-4 text-[11px] text-text-2">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-ok inline-block" />
            Credits
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-danger inline-block" />
            Debits
          </span>
        </div>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={chartData}
            margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
          >
            <CartesianGrid
              strokeDasharray="2 2"
              stroke="#2B2B2B"
              vertical={false}
            />
            <XAxis
              dataKey="date"
              stroke="#7C7C76"
              fontSize={10}
              tickLine={false}
              axisLine={{ stroke: "#333333" }}
            />
            <YAxis
              stroke="#7C7C76"
              fontSize={10}
              tickLine={false}
              axisLine={{ stroke: "#333333" }}
              tickFormatter={(v) =>
                `₹${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`
              }
            />
            <Tooltip
              content={({ active, payload, label }) => {
                if (active && payload && payload.length) {
                  return (
                    <div className="bg-surface border border-line p-2.5 rounded-[2px] text-xs space-y-1">
                      <p className="font-medium text-text">{label}</p>
                      {payload.map((entry: any, i: number) => (
                        <p
                          key={i}
                          className="font-mono tabular-nums flex items-center justify-between gap-4"
                          style={{ color: entry.color }}
                        >
                          <span>{entry.name}:</span>
                          <span className="font-medium">
                            {formatCurrency(entry.value)}
                          </span>
                        </p>
                      ))}
                    </div>
                  );
                }
                return null;
              }}
            />
            <Area
              type="monotone"
              dataKey="credits"
              name="Credits"
              stroke="#6B9474"
              strokeWidth={1.75}
              fill="#6B9474"
              fillOpacity={0.05}
              isAnimationActive={false}
            />
            <Area
              type="monotone"
              dataKey="debits"
              name="Debits"
              stroke="#B85C4A"
              strokeWidth={1.75}
              fill="#B85C4A"
              fillOpacity={0.05}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
