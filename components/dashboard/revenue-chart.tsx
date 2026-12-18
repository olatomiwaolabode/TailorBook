"use client";

import Link from "next/link";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";
import { formatNairaMinor } from "@/lib/customers/format";
import type { DashboardPeriod, DashboardSnapshot } from "@/lib/dashboard/schema";

const periodDescriptions: Record<DashboardPeriod, string> = {
  day: "Daily collections · last 14 days",
  week: "Weekly collections · last 12 weeks",
  month: "Monthly collections · last 12 months",
  year: "Yearly collections · last 5 years",
};

function getMinorUnits(value: unknown): string | null {
  if (typeof value !== "object" || value === null || !("amountMinor" in value)) return null;
  return typeof value.amountMinor === "string" ? value.amountMinor : null;
}

function RevenueTooltip({
  active,
  label,
  payload,
}: TooltipContentProps<number, string>) {
  if (!active || !payload?.length) return null;
  const amountMinor = getMinorUnits(payload[0]?.payload);
  if (amountMinor === null) return null;

  return (
    <div className="dashboard-chart-tooltip">
      <span>{label}</span>
      <b>{formatNairaMinor(amountMinor)}</b>
      <small>Recorded payments</small>
    </div>
  );
}

function formatBucket(value: string, period: DashboardPeriod, timezone: string) {
  const date = new Date(value);
  const options: Intl.DateTimeFormatOptions = period === "year"
    ? { year: "numeric" }
    : period === "month"
      ? { month: "short", year: "2-digit" }
      : { day: "numeric", month: "short" };
  return new Intl.DateTimeFormat("en-NG", { ...options, timeZone: timezone }).format(date);
}

function formatCompactNaira(value: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

export function RevenueChart({
  period,
  timezone,
  points,
}: {
  period: DashboardPeriod;
  timezone: string;
  points: DashboardSnapshot["revenue"];
}) {
  const chartData = points.map((point) => ({
    ...point,
    label: formatBucket(point.bucketAt, period, timezone),
    amountNaira: Number(BigInt(point.amountMinor)) / 100,
  }));
  const periodTotal = points.reduce((total, point) => total + BigInt(point.amountMinor), BigInt(0));
  const hasRevenue = periodTotal > BigInt(0);

  if (!hasRevenue) {
    return (
      <div className="dashboard-chart-empty">
        <p>No recorded payments in this period.</p>
        <Link href="/payments/new" className="text-link">Record a payment</Link>
      </div>
    );
  }

  return (
    <div className="dashboard-chart-wrap">
      <div className="dashboard-chart-summary">
        <div><span>Collected in this period</span><b>{formatNairaMinor(periodTotal.toString())}</b></div>
        <span>{periodDescriptions[period]}</span>
      </div>
      <div className="dashboard-chart" role="img" aria-label={`${periodDescriptions[period]} revenue chart`}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 8, right: 12, bottom: 0, left: 4 }} accessibilityLayer>
            <defs>
              <linearGradient id="revenue-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.18} />
                <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 5" />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--muted)", fontSize: 11 }}
              interval="preserveStartEnd"
              minTickGap={18}
            />
            <YAxis
              width={64}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--muted)", fontSize: 11 }}
              tickFormatter={formatCompactNaira}
            />
            <Tooltip
              content={(props) => <RevenueTooltip {...props} />}
              cursor={{ stroke: "var(--border)", strokeDasharray: "3 4" }}
              isAnimationActive="auto"
            />
            <Area
              type="monotone"
              dataKey="amountNaira"
              name="Collected"
              stroke="var(--primary)"
              strokeWidth={2}
              fill="url(#revenue-fill)"
              activeDot={{ r: 4, strokeWidth: 2, fill: "var(--surface)" }}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <p className="visually-hidden">
        {chartData.map((point) => `${point.label}: ${formatNairaMinor(point.amountMinor)}`).join(". ")}
      </p>
    </div>
  );
}
