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
      <div className="h-64 flex flex-col items-center justify-center text-ink-2 text-xs">
        <p>No historical transactions yet.</p>
      </div>
    );
  }

  return (
    <div className="w-full h-72 flex flex-col justify-between">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-ink-2">Daily activity</span>
        <div className="flex items-center gap-4 text-[11px] text-ink-2">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-0.5 bg-accent inline-block" />
            Credits
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-0.5 bg-danger inline-block" />
            Debits
          </span>
        </div>
      </div>

      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={chartData}
            margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
          >
            <CartesianGrid
              strokeDasharray="2 2"
              stroke="#CBD3CC"
              vertical={false}
            />
            <XAxis
              dataKey="date"
              stroke="#4D5B54"
              fontSize={11}
              tickLine={false}
              axisLine={{ stroke: "#CBD3CC" }}
            />
            <YAxis
              stroke="#4D5B54"
              fontSize={10}
              tickLine={false}
              axisLine={{ stroke: "#CBD3CC" }}
              tickFormatter={(v) =>
                `₹${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`
              }
            />
            <Tooltip
              content={({ active, payload, label }) => {
                if (active && payload && payload.length) {
                  return (
                    <div className="bg-paper border border-line p-2.5 rounded-[3px] text-xs space-y-1">
                      <p className="font-medium text-ink">{label}</p>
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
              stroke="#1F5F4A"
              strokeWidth={1.75}
              fill="#1F5F4A"
              fillOpacity={0.12}
            />
            <Area
              type="monotone"
              dataKey="debits"
              name="Debits"
              stroke="#A32A2A"
              strokeWidth={1.75}
              fill="#A32A2A"
              fillOpacity={0.08}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
