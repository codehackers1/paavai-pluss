"use client";

import { Area, AreaChart, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

export interface TrendDatum {
  date: string;
  value: number;
}

export function TrendChart({
  data,
  label,
  color = "#171e19",
}: {
  data: TrendDatum[];
  label: string;
  color?: string;
}) {
  if (data.length === 0) {
    return (
      <p className="rounded-xl border-2 border-dashed border-black px-4 py-8 text-center text-sm font-medium text-ink-muted">
        No data in the selected range.
      </p>
    );
  }
  return (
    <div className="h-64 w-full" aria-hidden>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ left: -12, right: 8, top: 8, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="rgba(0,0,0,0.18)" />
          <XAxis
            dataKey="date"
            tickFormatter={(value: string) => value.slice(5)}
            tick={{ fontSize: 11, fill: "#4a4433", fontWeight: 600 }}
            minTickGap={24}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fontSize: 11, fill: "#4a4433", fontWeight: 600 }}
            width={36}
          />
          <Tooltip
            contentStyle={{
              border: "2px solid #000",
              borderRadius: 8,
              fontSize: 12,
              background: "#ffe17c",
              color: "#000",
            }}
            formatter={(value) => [String(value), label]}
          />
          <Area
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={3}
            fill={color}
            fillOpacity={0.16}
            name={label}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
