import { createElement, Fragment } from "react";
import type { BarListDatum, DataTableColumn, DataTableRow, KpiBoardBreakdown, KpiBoardChart, KpiBoardMetric, KpiBoardRange, LineChartXBand } from "agentic-ds-kit";

/** Sample analytics for the KpiBoard docs: a B2B SaaS, four KPIs over three ranges. */
export const KPI_RANGES: KpiBoardRange[] = [
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "90d", label: "90 days" },
];

type Range = "7d" | "30d" | "90d";
type Datum = { label: string; value: number };

const RANGE_KEYS: Range[] = ["7d", "30d", "90d"];

/** 30 days ending Thu 12 Nov 2026. */
const DAYS = Array.from({ length: 30 }, (_, i) => new Date(Date.UTC(2026, 9, 14 + i)));
const dayLabel = (date: Date) => date.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

const POINTS: Record<Range, string[]> = {
  "7d": DAYS.slice(-7).map(dayLabel),
  "30d": DAYS.map(dayLabel),
  "90d": Array.from({ length: 13 }, (_, i) => `W${32 + i}`),
};

/**
 * Revenue per day: weekdays carry it, weekends dip, and two customers made the spikes (29 Oct
 * Northwind added seats, 6 Nov Umbrella Health renewed). This period sums to $48,200, the prior
 * 30 days to $42,900.
 */
const REVENUE_DAYS = [
  1509, 1565, 1494, 928, 996, 1616, 1543, 1593, 1693, 1657, 996, 1051, 1763, 1697, 1686, 2227, 1818, 1081, 1104, 1885, 1861, 1802, 1881, 2495,
  1179, 1164, 1983, 2019, 1944, 1970,
];
const REVENUE_PRIOR_DAYS = [
  1517, 1492, 1421, 920, 966, 1496, 1458, 1550, 1584, 1503, 936, 997, 1596, 1520, 1571, 1654, 1601, 962, 1015, 1684, 1606, 1599, 1698, 1699,
  1004, 1028, 1748, 1706, 1646, 1723,
];
/** Revenue per week over 13 weeks ($139,000), and the 13 weeks before ($109,400). */
const REVENUE_WEEKS = [9551, 9867, 9589, 10006, 10568, 10341, 10479, 11170, 11139, 11022, 11682, 11925, 11661];
const REVENUE_PRIOR_WEEKS = [8156, 7942, 7774, 8339, 8383, 8032, 8456, 8775, 8386, 8560, 9078, 8811, 8708];

const REVENUE: Record<Range, { now: number[]; prior: number[] }> = {
  // The last 7 days against the 7 before them.
  "7d": { now: REVENUE_DAYS.slice(-7), prior: REVENUE_DAYS.slice(-14, -7) },
  "30d": { now: REVENUE_DAYS, prior: REVENUE_PRIOR_DAYS },
  "90d": { now: REVENUE_WEEKS, prior: REVENUE_PRIOR_WEEKS },
};

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
const money = (n: number) => `$${n.toLocaleString("en-US")}`;
const compactMoney = (n: number) => (Math.abs(n) >= 1000 ? `$${(n / 1000).toFixed(1)}k` : `$${Math.round(n)}`);

/** Each weekend on a day axis, as shaded stretches. */
function weekends(range: Range): LineChartXBand[] {
  if (range === "90d") return [];
  const dates = range === "7d" ? DAYS.slice(-7) : DAYS;
  return dates.flatMap((date, i) => (date.getUTCDay() === 6 ? [{ from: i, to: Math.min(i + 1, dates.length - 1) }] : []));
}

/** "Up $5.3k on the prior 30 days", with the amount in the success text colour. */
function finding(range: Range, label: string) {
  const gain = sum(REVENUE[range].now) - sum(REVENUE[range].prior);
  const word = gain >= 0 ? "Up" : "Down";
  return createElement(
    Fragment,
    null,
    `${word} `,
    createElement("span", { style: { color: gain >= 0 ? "var(--status-success-text)" : "var(--status-danger-text)" } }, compactMoney(Math.abs(gain))),
    ` on the prior ${label}`,
  );
}

/** The latest point's chip, in dollars: "12 Nov · $1,970". */
const latest = (range: Range) => `${POINTS[range][POINTS[range].length - 1]} · ${money(REVENUE[range].now[REVENUE[range].now.length - 1])}`;

const REVENUE_CHART: Record<Range, KpiBoardChart> = {
  "7d": {
    finding: finding("7d", "7 days"),
    why: "Umbrella Health's renewal on 6 Nov is most of it.",
    prior: REVENUE["7d"].prior,
    endTag: latest("7d"),
    xBands: weekends("7d"),
    annotations: [{ index: 0, label: "Umbrella Health renewed", value: "+$1.3k" }],
  },
  "30d": {
    finding: finding("30d", "30 days"),
    why: "Northwind Traders and Umbrella Health brought half of it.",
    prior: REVENUE["30d"].prior,
    endTag: latest("30d"),
    xBands: weekends("30d"),
    annotations: [
      { index: 15, label: "Northwind added seats", value: "+$1.5k" },
      { index: 23, label: "Umbrella Health renewed", value: "+$1.3k" },
    ],
  },
  "90d": {
    finding: finding("90d", "90 days"),
    why: "Enterprise seats grew every month; Starter stayed flat.",
    prior: REVENUE["90d"].prior,
    endTag: latest("90d"),
  },
};

/** Rough size of each range against 30 days. */
const SCALE: Record<Range, number> = { "7d": 0.26, "30d": 1, "90d": 2.9 };

/** Customer, plan, revenue in 30 days, revenue change, change in percent. */
const CUSTOMERS: [string, string, number, number, string][] = [
  ["Northwind Traders", "Enterprise", 9840, 1501, "+18%"],
  ["Umbrella Health", "Enterprise", 5400, 1278, "+31%"],
  ["Globex", "Business", 7310, 414, "+6%"],
  ["Hooli", "Pro", 3180, 62, "+2%"],
  ["Initech", "Business", 5920, -247, "−4%"],
];

const PAGES: [string, number, string][] = [
  ["/dashboard", 6120, "+8%"],
  ["/reports/revenue", 3480, "+21%"],
  ["/agents", 2960, "+44%"],
  ["/settings/billing", 1210, "−3%"],
  ["/integrations", 980, "+5%"],
  ["/docs/api", 760, "+12%"],
];

const CHANNELS: [string, number, string, string][] = [
  ["Organic search", 184, "5.8%", "+0.6 pt"],
  ["Partner referrals", 42, "9.1%", "+1.2 pt"],
  ["Paid search", 112, "3.2%", "−0.4 pt"],
  ["Product Hunt", 61, "4.4%", "+2.0 pt"],
  ["Newsletter", 38, "6.7%", "+0.1 pt"],
];

const CHURN: [string, number, string, string][] = [
  ["Pro · monthly", 14, "2.1%", "Price"],
  ["Starter", 9, "3.4%", "Switched tool"],
  ["Pro · annual", 3, "0.6%", "Team left"],
  ["Business", 2, "0.4%", "Budget"],
];

const signed = (n: number) => `${n < 0 ? "−" : "+"}${money(Math.abs(n))}`;

/** What moved revenue: each customer's change, its bar a share of the largest change in the range. */
function revenueRows(range: Range): DataTableRow[] {
  const s = SCALE[range];
  const changes = CUSTOMERS.map(([, , , change]) => Math.round(change * s));
  const largest = Math.max(...changes.map((change) => Math.abs(change)), 1);
  return CUSTOMERS.map(([name, plan, amount, , percent], i) => ({
    id: `c${i}`,
    name: { type: "text", label: name, meta: `${plan} · ${percent}` },
    amount: money(Math.round(amount * s)),
    change: { type: "change", label: signed(changes[i]), value: Math.round((changes[i] / largest) * 100) },
    // Not a column: the raw change the table ranks by.
    delta: changes[i],
  }));
}

function rowsFor(range: Range): Record<string, DataTableRow[]> {
  const s = SCALE[range];
  const users = range === "7d" ? 0.4 : range === "90d" ? 1.8 : 1;
  return {
    revenue: revenueRows(range),
    users: PAGES.map(([page, count, change], i) => ({ id: `p${i}`, page, users: Math.round(count * users), change })),
    conversion: CHANNELS.map(([channel, trials, rate, change], i) => ({ id: `t${i}`, channel, trials: Math.max(1, Math.round(trials * s)), rate, change })),
    churn: CHURN.map(([plan, accounts, rate, reason], i) => ({ id: `x${i}`, plan, accounts: Math.max(1, Math.round(accounts * s)), rate, reason })),
  };
}

/** Revenue by plan in 30 days, with last period's figure, and the plan's accounts. */
const PLANS: [string, number, number, number][] = [
  ["Enterprise", 21400, 17893, 38],
  ["Business", 14900, 14204, 142],
  ["Pro", 9100, 8403, 318],
  ["Starter", 2800, 2399, 204],
];

function breakdown(range: Range): KpiBoardBreakdown {
  const s = SCALE[range];
  const data: BarListDatum[] = PLANS.map(([label, value, previous, accounts]) => ({
    label,
    value: Math.round(value * s),
    previous: Math.round(previous * s),
    meta: `${accounts} accounts`,
  }));
  return {
    title: "Revenue by plan",
    description: "Enterprise brings 44% of revenue from 38 accounts",
    data,
    valueFormatter: compactMoney,
  };
}

const revenueColumns: DataTableColumn[] = [
  { key: "name", header: "Customer", wrap: true },
  { key: "amount", header: "Revenue", type: "number", width: "7rem", hideBelow: "sm" },
  { key: "change", header: "Change", type: "number" },
];

const VS: Record<Range, string> = { "7d": "vs prior 7 days", "30d": "vs prior 30 days", "90d": "vs prior 90 days" };

export const KPI_METRICS: KpiBoardMetric[] = [
  {
    id: "revenue",
    label: "Revenue",
    icon: "CreditCard",
    goodWhen: "up",
    sparklineVariant: "area",
    sparklineTone: "trend",
    values: {
      "7d": { value: "$12.8k", delta: "+11.6%", trend: "up", deltaTone: "success", hint: VS["7d"] },
      "30d": { value: "$48.2k", delta: "+12.4%", trend: "up", deltaTone: "success", hint: VS["30d"] },
      "90d": { value: "$139k", delta: "+27.1%", trend: "up", deltaTone: "success", hint: VS["90d"] },
    },
    columns: revenueColumns,
    rowsTitle: "What moved it",
    rowsSubtitle: "Change in revenue per customer",
    rankBy: "delta",
    chart: REVENUE_CHART,
    breakdown: Object.fromEntries(RANGE_KEYS.map((range) => [range, breakdown(range)])),
  },
  {
    id: "users",
    label: "Active users",
    icon: "Users",
    goodWhen: "up",
    sparklineVariant: "plain",
    values: {
      "7d": { value: "4,912", delta: "+1.2%", trend: "up", deltaTone: "success", hint: VS["7d"] },
      "30d": { value: "12.4k", delta: "+4.1%", trend: "up", deltaTone: "success", hint: VS["30d"] },
      "90d": { value: "21.7k", delta: "+9.6%", trend: "up", deltaTone: "success", hint: VS["90d"] },
    },
    columns: [
      { key: "page", header: "Page", wrap: true },
      { key: "users", header: "Users", type: "number", sortable: true, width: "6rem" },
      { key: "change", header: "Change", type: "number", width: "5.5rem" },
    ],
    rowsTitle: "Top pages",
    rankBy: "users",
  },
  {
    id: "conversion",
    label: "Trial to paid",
    icon: "UserCheck",
    goodWhen: "up",
    sparklineVariant: "area",
    values: {
      "7d": { value: "4.6%", delta: "−0.3 pt", trend: "down", hint: VS["7d"] },
      "30d": { value: "5.1%", delta: "+0.4 pt", trend: "up", deltaTone: "success", hint: VS["30d"] },
      "90d": { value: "4.8%", delta: "No change", trend: "flat", hint: VS["90d"] },
    },
    columns: [
      { key: "channel", header: "Channel", wrap: true },
      { key: "trials", header: "Trials", type: "number", sortable: true, width: "5.5rem" },
      { key: "rate", header: "Rate", type: "number", width: "5rem", hideBelow: "sm" },
      { key: "change", header: "Change", type: "number", width: "5.5rem" },
    ],
    rowsTitle: "Top channels",
    rankBy: "trials",
  },
  {
    id: "churn",
    label: "Churn",
    icon: "UserMinus",
    goodWhen: "down",
    sparklineVariant: "area",
    sparklineTone: "trend",
    values: {
      "7d": { value: "0.4%", delta: "+0.1 pt", trend: "up", hint: VS["7d"] },
      "30d": { value: "1.5%", delta: "+0.3 pt", trend: "up", hint: VS["30d"] },
      "90d": { value: "3.9%", delta: "−0.8 pt", trend: "down", deltaTone: "success", hint: VS["90d"] },
    },
    columns: [
      { key: "plan", header: "Plan", wrap: true },
      { key: "accounts", header: "Accounts", type: "number", sortable: true, width: "6rem" },
      { key: "rate", header: "Rate", type: "number", width: "5rem", hideBelow: "sm" },
      { key: "reason", header: "Top reason", wrap: true, hideBelow: "sm" },
    ],
    rowsTitle: "Churn by plan",
    rankBy: "accounts",
  },
];

/** A steady trend with a weekly wave, the same on every load. `growth` is per range: churn rises in 30 days and falls over 90. */
function wave(range: Range, base: number, growth: number, swing: number, digits = 0): Datum[] {
  const labels = POINTS[range];
  const step = 10 ** digits;
  return labels.map((label, i) => {
    const t = i / Math.max(1, labels.length - 1);
    const weekly = range === "90d" ? Math.sin(i * 1.3) * 0.4 : Math.sin((i / 7) * Math.PI * 2 + 0.8);
    return { label, value: Math.round((base * (1 + growth * t) + swing * weekly) * step) / step };
  });
}

const SERIES_MAKERS: Record<string, (range: Range) => Datum[]> = {
  revenue: (r) => POINTS[r].map((label, i) => ({ label, value: REVENUE[r].now[i] })),
  users: (r) => wave(r, r === "90d" ? 4700 : 3900, 0.12, r === "90d" ? 220 : 640),
  conversion: (r) => wave(r, 4.7, 0.08, 0.35, 1),
  churn: (r) => wave(r, r === "90d" ? 1.5 : 1.2, r === "90d" ? -0.2 : 0.25, 0.08, 2),
};

function byRange<T>(make: (range: Range) => T): Record<string, T> {
  return Object.fromEntries(RANGE_KEYS.map((range) => [range, make(range)]));
}

/** series[metricId][range] */
export const KPI_SERIES: Record<string, Record<string, Datum[]>> = Object.fromEntries(
  Object.entries(SERIES_MAKERS).map(([id, make]) => [id, byRange(make)]),
);

/** rows[metricId][range] */
export const KPI_ROWS: Record<string, Record<string, DataTableRow[]>> = Object.fromEntries(
  KPI_METRICS.map((metric) => [metric.id, byRange((range) => rowsFor(range)[metric.id])]),
);
