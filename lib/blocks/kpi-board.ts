import contract from "../../packages/kit/contracts/kpiboard.json";
import type { BlockDoc } from "./types";

export const kpiBoardDoc: BlockDoc = {
  slug: "kpi-board",
  label: "KPI board",
  name: "KpiBoard",
  contract,
  lead: "The top of a dashboard: three to six KPIs, a chart for the one you pick, and the rows that moved it.",
  details:
    "Three to six KPIs sit in a selectable Scoreboard, the only picker (five or six wrap; on a phone they go two by two): the chart and the table follow the one marked Charted. Deltas read Better or Worse. Give a metric a prior period and the chart leads with its finding, the gain over the dashed prior filled, weekends shaded and the days that moved it pinned. A breakdown adds a BarList card beside the table. One range control changes all of them.",
  usage: `import { KpiBoard } from "agentic-ds-kit";

export function Dashboard({ metrics, series, rows }) {
  return (
    <main className="layout-content">
      <KpiBoard
        metrics={metrics}        // { id, label, icon?, goodWhen?, values: { [range]: { value, delta?, hint? } }, columns, chart?, breakdown? }[]
        series={series}          // series[metricId][range]: { label, value }[]
        rows={rows}              // rows[metricId][range]: DataTable rows, each with an id
        ranges={[
          { value: "7d", label: "7 days" },
          { value: "30d", label: "30 days" },
          { value: "90d", label: "90 days" },
        ]}
        defaultRange="30d"       // or range + onRangeChange
        defaultSelectedMetric="revenue" // or selectedMetric + onSelectedMetricChange
      />
    </main>
  );
}`,
};
