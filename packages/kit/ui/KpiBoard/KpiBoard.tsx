"use client";

import { useId, useMemo, useState } from "react";
import { mergeRefs } from "../shared/mergeRefs";
import { useNarrow } from "../shared/useNarrow";
import { BarList } from "../BarList";
import { Card } from "../Card";
import { DataTable } from "../DataTable";
import { LineChart } from "../LineChart";
import { Scoreboard } from "../Scoreboard";
import { SegmentedControl } from "../SegmentedControl";
import { cx } from "../shared/cx";
import { breakdownFor, cardsFor, chartFor, resolveMetric, resolveRange, seriesFor, spacedLabels, threeLabels, topRows } from "./kpiBoard.logic";
import type { KpiBoardProps } from "./KpiBoard.types";
import styles from "./KpiBoard.module.css";
import { nisthaAttr } from "../shared/inspect";

/** Block width (rem) below which the strip turns divided: --grid-breakpoint-sm. */
const NARROW_REM = 40;

export type {
  KpiBoardProps,
  KpiBoardMetric,
  KpiBoardRange,
  KpiBoardValue,
  KpiBoardChart,
  KpiBoardBreakdown,
  KpiBoardSparklineVariant,
} from "./KpiBoard.types";

/**
 * Block: the top of a dashboard. A Scoreboard of KPIs that doubles as the picker, a LineChart of
 * the picked KPI, and a DataTable of the top rows behind it, all under one range control.
 */
export function KpiBoard(props: KpiBoardProps) {
  const {
    metrics,
    series,
    rows,
    ranges,
    range: rangeProp,
    defaultRange,
    onRangeChange,
    selectedMetric: selectedProp,
    defaultSelectedMetric,
    onSelectedMetricChange,
    rowLimit = 5,
    description,
    title = "Key metrics",
    className,
    ref,
    ...rest
  } = props;
  const titleId = useId();
  // Below --grid-breakpoint-sm (40rem) of block width the strip turns divided and goes 2×2.
  const { ref: measureRef, narrow } = useNarrow<HTMLElement>(NARROW_REM);
  const rootRef = useMemo(() => mergeRefs<HTMLElement>(measureRef, ref), [measureRef, ref]);
  const [innerRange, setInnerRange] = useState(defaultRange);
  const [innerSelected, setInnerSelected] = useState(defaultSelectedMetric);
  const range = resolveRange(ranges, rangeProp ?? innerRange);
  const metric = resolveMetric(metrics, selectedProp ?? innerSelected);

  const cards = useMemo(() => cardsFor(metrics, range, metric?.id, series), [metrics, range, metric?.id, series]);
  const data = useMemo(() => seriesFor(series, metric?.id, range?.value), [series, metric?.id, range?.value]);
  const top = useMemo(() => topRows(rows, metric, range?.value, rowLimit), [rows, metric, range?.value, rowLimit]);

  function changeRange(next: string) {
    if (rangeProp === undefined) setInnerRange(next);
    onRangeChange?.(next);
  }

  function select(next: string) {
    if (selectedProp === undefined) setInnerSelected(next);
    onSelectedMetricChange?.(next);
  }

  const rangeText = range ? ` · ${range.label}` : "";
  const rowsTitle = metric?.rowsTitle ?? "Top rows";
  const chart = chartFor(metric, range?.value);
  const breakdown = breakdownFor(metric, range?.value);
  // A prior period on the same labels: this period over a dashed prior, the gain between them filled.
  const prior = chart?.prior && chart.prior.length === data.length ? chart.prior : undefined;
  const chartSeries = useMemo(
    () =>
      prior
        ? [
            { label: "This period", data: data.map((datum) => datum.value), endTag: chart?.endTag ?? true },
            { label: range ? `Prior ${range.label}` : "Prior period", data: prior, dashed: true },
          ]
        : undefined,
    [data, prior, range, chart?.endTag],
  );
  const chartLabels = useMemo(() => data.map((datum) => datum.label), [data]);
  // Phone: first, middle and last. Wider: about five evenly spaced labels plus the ends.
  const axisLabels = useMemo(
    () => (narrow ? (data.length > 3 ? threeLabels(data.length) : undefined) : spacedLabels(data.length)),
    [narrow, data.length],
  );

  return (
    <section {...rest} {...nisthaAttr("kpiboard", rest)} ref={rootRef} className={cx(styles.root, className)} aria-labelledby={titleId}>
      <header className={styles.head}>
        <div className={styles.heading}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          {description ? <p className={styles.lead}>{description}</p> : null}
        </div>
        {ranges.length ? (
          <SegmentedControl
            size="sm"
            ariaLabel="Range"
            value={range?.value}
            onChange={changeRange}
            items={ranges.map((item) => ({ value: item.value, label: item.label }))}
          />
        ) : null}
      </header>

      <Scoreboard
        aria-label={`${title}, pick one to chart`}
        appearance={narrow ? "divided" : "cards"}
        selectable
        value={metric?.id}
        onValueChange={select}
        items={cards.map(({ selected: _selected, badge, ...card }) => {
          void _selected;
          return badge ? { ...card, badge, badgeTone: "brand" as const } : card;
        })}
      />

      {metric ? (
        <>
          <LineChart
            // A new metric or range is a new chart: the key replays the reveal (off under reduced motion).
            key={`${metric.id}:${range?.value ?? ""}`}
            animate
            title={`${metric.label}${rangeText}`}
            finding={chart?.finding}
            description={chart?.why}
            {...(chartSeries ? { labels: chartLabels, series: chartSeries, fillBetween: { upper: 0, lower: 1, label: "Gain on prior" } } : { data })}
            variant={chartSeries ? "line" : "area"}
            height={240}
            xBands={chart?.xBands}
            annotations={chart?.annotations}
            annotationLayout="auto"
            formatLabel={axisLabels}
            emptyLabel="No data for this range"
          />
          <div className={cx(breakdown && "layout-split", styles.below)}>
            <Card title={rowsTitle} description={metric.rowsSubtitle} flush>
              <DataTable
                ariaLabel={`${rowsTitle}${rangeText}`}
                cellSize="sm"
                columns={metric.columns}
                rows={top}
                emptyMessage="No rows for this range"
              />
            </Card>
            {breakdown ? (
              <Card title={breakdown.title} description={breakdown.description}>
                <BarList
                  data={breakdown.data}
                  scale="total"
                  valueFormatter={breakdown.valueFormatter}
                  goodWhen={breakdown.goodWhen}
                  label={`${breakdown.title}${rangeText}`}
                />
              </Card>
            ) : null}
          </div>
        </>
      ) : null}
    </section>
  );
}
