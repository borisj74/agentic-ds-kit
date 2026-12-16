"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { BellOff, CircleDot, History, Minus, Sparkles, TrendingDown, TrendingUp, type LucideIcon } from "lucide-react";
import { ICON_STROKE } from "../../lib/icon";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { Card } from "../Card";
import { CardFooter } from "../Card/CardFooter";
import { Empty } from "../Empty";
import { FilterBar } from "../FilterBar";
import { LineChart } from "../LineChart";
import { Link } from "../Link";
import { NumberTransition } from "../NumberTransition";
import { RadioGroup } from "../RadioGroup";
import { Table } from "../Table";
import { ToolCallCard } from "../ToolCallCard";
import { cx } from "../shared/cx";
import { nisthaAttr } from "../shared/inspect";
import { useKitLabels, type KitLabels } from "../shared/labels";
import {
  STATUSES,
  STATUS_LABEL,
  agentNames,
  chartRead,
  errorLine,
  filterClusters,
  groupClusters,
  plural,
  sortClusters,
  trendWords,
  type TrendDirection,
} from "./failureClusters.logic";
import type { FailureCluster, FailureClusterStatus, FailureClustersProps, FailureFilters } from "./FailureClusters.types";
import styles from "./FailureClusters.module.css";

export type {
  FailureClustersProps,
  FailureCluster,
  FailureClusterStatus,
  FailureAgent,
  FailureRun,
  FailureSample,
  FailureIssue,
  FailureFilters,
} from "./FailureClusters.types";

const STATUS_TONE: Record<FailureClusterStatus, "warning" | "neutral" | "success" | "danger"> = {
  new: "warning",
  known: "neutral",
  fixed: "success",
  regressed: "danger",
};
const TREND_ICON: Record<TrendDirection, LucideIcon> = { up: TrendingUp, down: TrendingDown, flat: Minus, new: Sparkles };
const DEFAULT_TIMES = ["Last hour", "Last 24 hours", "Last 7 days"];
const ANY = "__any";

type FilterKey = keyof FailureFilters;

/**
 * Block: failed runs across many agents, grouped by likely cause and by what needs a person
 * (Needs a look, Known, Fixed), so ops fixes causes rather than single runs. The opened cause reads
 * like a ticket: its facts, the failing call, then the chart against the previous period. Recent
 * runs for it sit in a Card under the list and the detail.
 */
export function FailureClusters({
  clusters,
  title = "Failures",
  selectedId: selectedProp,
  onSelect,
  filters: filtersProp,
  onFiltersChange,
  timeOptions = DEFAULT_TIMES,
  onMarkKnown,
  onMute,
  onOpenIssue,
  className,
  ref,
  ...rest
}: FailureClustersProps) {
  const labels = useKitLabels();
  const base = useId();
  const titleId = `${base}-title`;
  const detailTitleId = `${base}-detail`;
  const [innerFilters, setInnerFilters] = useState<FailureFilters>({});
  const [innerSelected, setInnerSelected] = useState<string | null>(null);
  const [openFilter, setOpenFilter] = useState<FilterKey | undefined>();
  const optionRefs = useRef(new Map<string, HTMLDivElement | null>());
  const filters = filtersProp ?? innerFilters;
  const shown = filterClusters(clusters, filters);
  const groups = groupClusters(shown);
  const wanted = selectedProp === undefined ? innerSelected : selectedProp;
  // Default selection stays the largest cause; the list itself is in triage order.
  const selected = shown.find((c) => c.id === wanted) ?? sortClusters(shown)[0] ?? null;

  function setFilters(next: FailureFilters) {
    if (filtersProp === undefined) setInnerFilters(next);
    onFiltersChange?.(next);
  }

  function select(id: string, focus = false) {
    if (selectedProp === undefined) setInnerSelected(id);
    onSelect?.(id);
    if (focus) optionRefs.current.get(id)?.focus();
  }

  function handleListKey(event: KeyboardEvent<HTMLDivElement>) {
    if (!selected) return;
    const index = shown.findIndex((c) => c.id === selected.id);
    let next = -1;
    if (event.key === "ArrowDown") next = Math.min(shown.length - 1, index + 1);
    else if (event.key === "ArrowUp") next = Math.max(0, index - 1);
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = shown.length - 1;
    if (next < 0) return;
    event.preventDefault();
    select(shown[next].id, true);
  }

  const options: Record<FilterKey, { label: string; values: { value: string; label: string }[] }> = {
    time: { label: "Time", values: timeOptions.map((t) => ({ value: t, label: t })) },
    agent: { label: "Agent", values: agentNames(clusters).map((a) => ({ value: a, label: a })) },
    status: { label: "Status", values: STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s] })) },
  };
  const filterKeys: FilterKey[] = ["time", "agent", "status"];
  const valueLabel = (key: FilterKey) => (key === "status" && filters.status ? STATUS_LABEL[filters.status] : (filters[key] as string | undefined));
  const total = shown.reduce((sum, c) => sum + c.count, 0);
  const needLook = groups.find((g) => g.group === "attention")?.clusters.length ?? 0;
  const lead = [
    `${plural(total, "failed run")} in ${plural(shown.length, "cause")}`,
    needLook > 0 ? labels.failureNeedLook(needLook) : null,
    filters.time ? `${filters.time.charAt(0).toLowerCase()}${filters.time.slice(1)}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <section {...rest} {...nisthaAttr("failureclusters", rest)} ref={ref} className={cx(styles.root, className)} aria-labelledby={titleId}>
      <header className={styles.head}>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        <p className={styles.lead}>{shown.length > 0 ? lead : "Nothing failed in this window."}</p>
      </header>

      <div className={cx("layout-split--secondary", styles.columns)}>
        <div className={styles.listColumn}>
          <FilterBar
            size="sm"
            ariaLabel="Filter failures"
            filters={filterKeys.map((key) => ({ id: key, label: options[key].label, value: valueLabel(key) }))}
            openId={openFilter}
            onFilterClick={(id) => setOpenFilter((current) => (current === id ? undefined : (id as FilterKey)))}
            renderOptions={(id) => {
              const key = id as FilterKey;
              return (
                <RadioGroup
                  name={`${base}-${key}`}
                  legend={options[key].label}
                  size="sm"
                  options={[{ value: ANY, label: "Any" }, ...options[key].values]}
                  value={(filters[key] as string | undefined) ?? ANY}
                  onChange={(value) => {
                    setFilters({ ...filters, [key]: value === ANY ? undefined : value });
                    setOpenFilter(undefined);
                  }}
                />
              );
            }}
            onClear={() => {
              setFilters({});
              setOpenFilter(undefined);
            }}
          />

          {shown.length === 0 ? (
            <Empty icon="CircleCheck" title="No failures in this window" description="Try a longer window or clear the filters." outlined />
          ) : (
            <div role="listbox" aria-label={`Failure causes, ${shown.length}`} className={styles.list} onKeyDown={handleListKey}>
              {groups.map((group) => {
                const name = labels.failureGroup(group.group);
                return (
                  <div key={group.group} role="group" aria-label={`${name}, ${plural(group.total, "failed run")}`} className={styles.group}>
                    <div className={styles.groupHead} aria-hidden="true">
                      <span>{name}</span>
                      <span className={styles.groupTotal}>{group.total}</span>
                    </div>
                    {group.clusters.map((cluster) => (
                      <ClusterOption
                        key={cluster.id}
                        cluster={cluster}
                        labels={labels}
                        selected={cluster.id === selected?.id}
                        optionRef={(node) => {
                          optionRefs.current.set(cluster.id, node);
                        }}
                        onSelect={() => select(cluster.id)}
                      />
                    ))}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {selected ? (
          <ClusterDetail
            cluster={selected}
            titleId={detailTitleId}
            labels={labels}
            time={filters.time}
            onMarkKnown={onMarkKnown}
            onMute={onMute}
            onOpenIssue={onOpenIssue}
          />
        ) : null}
      </div>

      {selected ? (
        <Card
          flush
          className={styles.runs}
          title={labels.failureRecentRuns}
          description={labels.failureRecentRunsFor(selected.runs.length, selected.title)}
        >
          {/* The Card title names the table; no repeated caption under it. */}
          <Table
            columns={[
              { key: "run", header: "Run" },
              { key: "agent", header: "Agent" },
              { key: "when", header: "When" },
              { key: "step", header: "Step" },
            ]}
            rows={selected.runs.map((run) => ({
              run: run.href ? (
                <Link href={run.href} variant="inline">
                  {run.label}
                </Link>
              ) : (
                run.label
              ),
              agent: run.agent,
              when: run.when,
              step: run.step,
            }))}
            emptyLabel="No runs in this window"
          />
        </Card>
      ) : null}
    </section>
  );
}

function ClusterOption({
  cluster,
  labels,
  selected,
  optionRef,
  onSelect,
}: {
  cluster: FailureCluster;
  labels: KitLabels;
  selected: boolean;
  optionRef: (node: HTMLDivElement | null) => void;
  onSelect: () => void;
}) {
  const regressed = cluster.status === "regressed";
  const trend = trendWords(cluster.trend);
  const TrendIcon = regressed ? History : TREND_ICON[trend.direction];
  const words = regressed ? labels.failureBack(cluster.fixedAt) : trend.text;
  return (
    <div
      ref={optionRef}
      role="option"
      aria-selected={selected}
      tabIndex={selected ? 0 : -1}
      className={cx(styles.option, selected && styles.selected)}
      onClick={onSelect}
    >
      <span className={styles.optionTop}>
        <span className={styles.cause}>{cluster.title}</span>
        <NumberTransition className={styles.count} value={cluster.count} label={plural(cluster.count, "failed run")} />
      </span>
      <span className={styles.errorLine}>{errorLine(cluster.sample.error)}</span>
      <span className={styles.optionMeta}>
        <Badge tone={STATUS_TONE[cluster.status]} appearance="soft" size="sm">
          {STATUS_LABEL[cluster.status]}
        </Badge>
        <span className={styles.trend}>
          <TrendIcon size={12} className={styles.metaIcon} strokeWidth={ICON_STROKE} aria-hidden="true" />
          {cluster.issue ? `${words} · ${cluster.issue.key}` : words}
        </span>
      </span>
    </div>
  );
}

function ClusterDetail({
  cluster,
  titleId,
  labels,
  time,
  onMarkKnown,
  onMute,
  onOpenIssue,
}: {
  cluster: FailureCluster;
  titleId: string;
  labels: KitLabels;
  time?: string;
  onMarkKnown?: (id: string) => void;
  onMute?: (id: string) => void;
  onOpenIssue?: (id: string) => void;
}) {
  const chartLabels = cluster.trendLabels ?? cluster.trend.map((_, i) => `Period ${i + 1}`);
  const read = chartRead(cluster.trend);
  const series: { label: string; data: number[]; dashed?: boolean }[] = [{ label: "Failed runs", data: cluster.trend }];
  if (cluster.previousTrend?.length) series.push({ label: labels.failurePrevious(time), data: cluster.previousTrend, dashed: true });
  const facts: { key: "runs" | "agents" | "firstSeen" | "lastSeen"; value: ReactNode }[] = [
    {
      key: "runs",
      value: <NumberTransition className={styles.factMetric} value={cluster.count} label={plural(cluster.count, "failed run")} />,
    },
    { key: "agents", value: cluster.agents.map((a) => a.name).join(", ") },
    { key: "firstSeen", value: cluster.firstSeen },
    { key: "lastSeen", value: cluster.lastSeen },
  ];
  return (
    <section className={styles.detail} aria-labelledby={titleId}>
      <header className={styles.detailHead}>
        <div className={styles.detailTitleRow}>
          <h3 id={titleId} className={styles.detailTitle}>
            {cluster.title}
          </h3>
          <Badge tone={STATUS_TONE[cluster.status]} appearance="soft" size="sm">
            {STATUS_LABEL[cluster.status]}
          </Badge>
          {cluster.issue ? (
            cluster.issue.href ? (
              <Link href={cluster.issue.href} variant="inline" className={styles.issue}>
                {cluster.issue.key}
              </Link>
            ) : (
              <span className={styles.issue}>{cluster.issue.key}</span>
            )
          ) : null}
        </div>
        {cluster.sample.summary ? <p className={styles.summary}>{cluster.sample.summary}</p> : null}
      </header>

      <dl className={styles.facts}>
        {facts.map((fact) => (
          <div key={fact.key} className={styles.fact}>
            <dt className={styles.factLabel}>{labels.failureFact(fact.key)}</dt>
            <dd className={styles.factValue}>{fact.value}</dd>
          </div>
        ))}
      </dl>

      <div className={styles.block}>
        <h4 className={styles.sectionTitle}>Sample failing call</h4>
        <ToolCallCard
          className={styles.sample}
          name={cluster.sample.name}
          status="error"
          duration={cluster.sample.duration}
          args={cluster.sample.args}
          error={cluster.sample.error}
          defaultExpanded
        />
      </div>

      <LineChart
        title="Failures over time"
        description={labels.failureChartRead(read.last, chartLabels[chartLabels.length - 1], read.ratio)}
        labels={chartLabels}
        series={series}
        variant="area"
        height={200}
        includeZero
        referenceLine={read.average > 0 ? { value: read.average, label: labels.failureAverage(read.average), highlight: "above" } : undefined}
        highlightLast
        tickInterval={Math.max(1, Math.ceil(chartLabels.length / 4))}
      />

      {/* Actions come after the evidence, in reading and tab order. */}
      {onMarkKnown || onMute || onOpenIssue ? (
        <CardFooter
          className={styles.actions}
          end={
            <>
              {onMute ? (
                <Button size="sm" appearance="ghost" mode="neutral" iconStart={BellOff} disabled={Boolean(cluster.mutedUntil)} onClick={() => onMute(cluster.id)}>
                  {cluster.mutedUntil ? `Muted ${cluster.mutedUntil}` : "Mute 24h"}
                </Button>
              ) : null}
              {onMarkKnown && cluster.status !== "known" ? (
                <Button size="sm" appearance="ghost" mode="neutral" onClick={() => onMarkKnown(cluster.id)}>
                  Mark known
                </Button>
              ) : null}
              {onOpenIssue ? (
                <Button size="sm" appearance="outline" mode="neutral" iconStart={CircleDot} onClick={() => onOpenIssue(cluster.id)}>
                  Open issue
                </Button>
              ) : null}
            </>
          }
        />
      ) : null}
    </section>
  );
}
