"use client";

import { BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

export interface ChartDatum {
  label: string;
  value: number;
}

export function PollResultsChart({ data }: { data: ChartDatum[] }) {
  if (data.length === 0) return null;
  return (
    <div className="h-72 w-full" aria-hidden>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ left: 8, right: 24, top: 8, bottom: 8 }}>
          <CartesianGrid horizontal={false} stroke="rgba(0,0,0,0.18)" />
          <XAxis
            type="number"
            allowDecimals={false}
            tick={{ fontSize: 12, fill: "#4a4433", fontWeight: 600 }}
          />
          <YAxis
            type="category"
            dataKey="label"
            width={160}
            tick={{ fontSize: 12, fill: "#000000", fontWeight: 700 }}
          />
          <Tooltip
            cursor={{ fill: "rgba(183,198,194,0.45)" }}
            contentStyle={{
              border: "2px solid #000",
              borderRadius: 8,
              fontSize: 12,
              background: "#ffe17c",
              color: "#000",
            }}
          />
          <Bar dataKey="value" fill="#171e19" radius={[0, 0, 0, 0]} name="Selections" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
