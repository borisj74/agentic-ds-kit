"use client";

import { useId, useMemo } from "react";
import { Alert } from "../Alert";
import type { BadgeTone } from "../Badge/Badge.types";
import { BarList } from "../BarList";
import { Card } from "../Card";
import { LineChart } from "../LineChart";
import { ListView } from "../ListView";
import { Scoreboard } from "../Scoreboard";
import type { ScoreboardItem } from "../Scoreboard/Scoreboard.types";
import { SegmentedControl } from "../SegmentedControl";
import { cx } from "../shared/cx";
import { nisthaAttr } from "../shared/inspect";
import { mergeRefs } from "../shared/mergeRefs";
import { useNarrow } from "../shared/useNarrow";
import { axisIndexes, moneyFormatter, percentOf, perDay, pinnedSpikes, splitViews } from "./agentSpend.logic";
import type { AgentSpendProps, AgentSpendSplitBy, AgentSpendSpikeStatus } from "./AgentSpend.types";
import styles from "./AgentSpend.module.css";

export type {
  AgentSpendBudget,
  AgentSpendForecast,
  AgentSpendPeriod,
  AgentSpendProps,
  AgentSpendRange,
  AgentSpendSpent,
  AgentSpendSpike,
  AgentSpendSpikeStatus,
  AgentSpendSplit,
  AgentSpendSplitBy,
  AgentSpendSplitRow,
} from "./AgentSpend.types";

/** Below this block width (rem; --grid-breakpoint-sm) the block goes compact: shorter chart marks, no sparkline. */
const COMPACT_BELOW_REM = 40;

const NUMBER_WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];

/** "Two spikes", "12 spikes": words up to nine, as in running copy. */
function countWords(count: number, noun: string): string {
  return `${NUMBER_WORDS[count] ?? count} ${noun}${count === 1 ? "" : "s"}`;
}

const SPLIT_LABEL: Record<AgentSpendSplitBy, string> = { agent: "Agent", project: "Project", model: "Model" };

/** Status words carry the meaning; the tone only backs them up. */
const SPIKE_STATUS: Record<AgentSpendSpikeStatus, { label: string; tone: BadgeTone }> = {
  open: { label: "Not explained", tone: "danger" },
  expected: { label: "Expected", tone: "neutral" },
  checked: { label: "Checked", tone: "success" },
};

/**
 * Block: what running agents cost this period against its budget. A header with the range control;
 * a warning Alert while the forecast passes the budget (Adjust budget, the one solid primary, and
 * Open spike); a Scoreboard of Spent so far, Forecast, Left to spend and Daily average; the running
 * total as a LineChart with the forecast past the budget in danger, the over-budget days shaded and
 * the spikes pinned; then Where it went (BarList by agent, project or model) beside Spikes worth a
 * look (ListView). It composes kit pieces only.
 */
export function AgentSpend(props: AgentSpendProps) {
  const {
    title = "Agent spend",
    subtitle,
    period,
    currency = "USD",
    budget,
    spent,
    forecast,
    daily,
    split,
    splitBy,
    spikes = [],
    alertTitle,
    alertBody,
    chartHeadline,
    chartSubtitle,
    splitSubtitle,
    spikesSubtitle = "Days an agent spent more than twice its usual day",
    spikesFooter,
    onAdjustBudget,
    onReviewSpike,
    onMarkExpected,
    onSplitChange,
    onRangeChange,
    className,
    ref,
    ...rest
  } = props;
  const titleId = useId();
  const chartTitleId = useId();
  const { ref: sizeRef, narrow: compact } = useNarrow<HTMLElement>(COMPACT_BELOW_REM);
  const money = useMemo(() => moneyFormatter(currency), [currency]);

  const { labels, today, name } = period;
  const last = labels.length - 1;
  const endLabel = labels[last] ?? "";
  const over = forecast.amount - budget.amount;
  const isOver = over > 0;
  const overOn = isOver ? forecast.overOn : undefined;
  const left = Math.max(budget.amount - spent.amount, 0);
  const daysLeft = Math.max(last - today, 0);
  const average = today >= 0 ? spent.amount / (today + 1) : 0;
  const perDayLeft = daysLeft > 0 ? left / daysLeft : 0;

  const pins = pinnedSpikes(spikes, labels);
  const firstOpen = spikes.find((spike) => spike.status === "open");

  // Scoreboard: four plain figures. Words carry every judgement (Over budget, Worse).
  const averageChange =
    spent.previousAverage && spent.previousAverage > 0
      ? Math.round(((average - spent.previousAverage) / spent.previousAverage) * 100)
      : undefined;
  const figures: ScoreboardItem[] = [
    {
      id: "spent",
      label: "Spent so far",
      icon: "Wallet",
      value: money(spent.amount),
      meter: {
        value: spent.amount,
        max: budget.amount,
        label: compact
          ? `of ${money(budget.amount)}`
          : `of ${money(budget.amount)} · ${percentOf(today + 1, labels.length)}% of the month gone`,
      },
    },
    {
      id: "forecast",
      label: compact ? "Forecast" : `Forecast to ${endLabel}`,
      icon: "TrendingUp",
      value: money(forecast.amount),
      // Compact cards are too narrow for label and badge; the Worse delta still says it.
      badge: isOver && !compact ? "Over budget" : undefined,
      badgeTone: "danger",
      delta: isOver ? `+${money(over)}` : undefined,
      trend: isOver ? "up" : "neutral",
      goodWhen: "down",
      deltaAppearance: "badge",
      hint:
        isOver && overOn !== undefined && !compact
          ? `vs ${money(budget.amount)} budget · passes it ${labels[overOn]}`
          : `vs ${money(budget.amount)} budget`,
    },
    {
      id: "left",
      label: "Left to spend",
      icon: "Gauge",
      value: money(left),
      hint:
        daysLeft > 0
          ? compact
            ? `${money(perDayLeft)} a day · ${daysLeft} days left`
            : `About ${money(perDayLeft)} a day keeps ${name} inside · ${daysLeft} days left`
          : `${name} ends today`,
    },
    {
      id: "daily",
      label: "Daily average",
      icon: "Calendar",
      value: money(average),
      sparkline: compact ? undefined : perDay(daily),
      sparklineMarker: compact ? undefined : true,
      delta: averageChange !== undefined ? `${averageChange > 0 ? "+" : ""}${averageChange}%` : undefined,
      trend: averageChange === undefined || averageChange === 0 ? "neutral" : averageChange > 0 ? "up" : "down",
      goodWhen: "down",
      deltaAppearance: "badge",
      hint: averageChange !== undefined ? spent.compareLabel : undefined,
    },
  ];

  // Chart: spent stops at today, the forecast runs on from it; past the budget turns danger.
  const runningSpent = labels.map((_, index) => (index <= today ? daily[index] : undefined));
  const shown = axisIndexes(labels.length, today, overOn, compact);
  const overDays = overOn !== undefined ? last - overOn + 1 : 0;
  const pinnedExtra = pins.reduce((sum, pin) => sum + pin.extra, 0);
  const subtitleText =
    chartSubtitle ??
    (pins.length
      ? `${countWords(pins.length, "spike")}, ${pins.map((pin) => pin.spike.day).join(" and ")}, cost ${money(pinnedExtra)} more than those agents' usual days.`
      : undefined);

  // Where it went.
  const views = splitViews(split);
  const view = splitBy && views.includes(splitBy) ? splitBy : views[0];
  const rows = view ? (split?.[view] ?? []) : [];
  const total = rows.reduce((sum, row) => sum + Math.max(row.value, 0), 0);
  const top = [...rows].sort((a, b) => b.value - a.value)[0];
  const topChange = top?.previous && top.previous > 0 ? Math.round(((top.value - top.previous) / top.previous) * 100) : undefined;
  const splitText =
    splitSubtitle ??
    (top
      ? `${top.label} is ${percentOf(top.value, total)}% of ${name}${topChange ? `, ${topChange > 0 ? "up" : "down"} ${Math.abs(topChange)}%` : ""}`
      : undefined);

  return (
    <section
      {...rest} {...nisthaAttr("agentspend", rest)}
      ref={mergeRefs(sizeRef, ref)}
      className={cx(styles.root, className)}
      aria-labelledby={titleId}
    >
      <header className={styles.head}>
        <div className={styles.heading}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          {subtitle ? <p className={styles.subtitle}>{subtitle}</p> : null}
        </div>
        {period.ranges?.length ? (
          <SegmentedControl
            size="sm"
            ariaLabel="Range"
            items={period.ranges}
            value={period.range ?? period.ranges[0].value}
            onChange={(value) => onRangeChange?.(value)}
          />
        ) : null}
      </header>

      {isOver ? (
        <Alert
          variant="warning"
          placement="page"
          eyebrow="Budget"
          title={alertTitle ?? `${name} passes its ${money(budget.amount)} budget${overOn !== undefined ? ` on ${labels[overOn]}` : ""} at this pace`}
          action={onAdjustBudget ? { label: "Adjust budget", onClick: onAdjustBudget } : undefined}
          secondaryAction={
            firstOpen && onReviewSpike ? { label: `Open ${firstOpen.day} spike`, onClick: () => onReviewSpike(firstOpen.id) } : undefined
          }
        >
          {alertBody}
        </Alert>
      ) : null}

      <Scoreboard aria-label={`${name} spend`} items={figures} />

      <Card className={styles.chartCard} aria-labelledby={chartTitleId}>
        <div className={styles.cardHead}>
          <p className={styles.eyebrow}>Spend so far · {name}</p>
          <h3 id={chartTitleId} className={styles.headline}>
            {chartHeadline ?? (
              <>
                On pace for {money(forecast.amount)},{" "}
                {isOver ? (
                  <span className={styles.over}>{money(over)} over</span>
                ) : (
                  <>{money(budget.amount - forecast.amount)} under</>
                )}{" "}
                the budget
              </>
            )}
          </h3>
          {subtitleText ? <p className={styles.cardSubtitle}>{subtitleText}</p> : null}
        </div>
        {/* Directly in the Card body, so the chart drops its own frame. */}
        <LineChart
          aria-label={`Spend so far, ${name}`}
          variant="area"
          missing="gap"
          height={compact ? 240 : 300}
          labels={labels}
          formatLabel={(label, index) => (!shown.has(index) ? "" : index === today ? "Today" : label)}
          series={[
            {
              label: "Spent",
              data: runningSpent as number[],
              endTag: compact ? money(spent.amount) : `${labels[today]} · ${money(spent.amount)}`,
            },
            {
              label: "Forecast",
              data: forecast.data as number[],
              dashed: true,
              color: "var(--chart-1)",
              endTag: compact ? money(forecast.amount) : `${endLabel} · ${money(forecast.amount)}`,
            },
          ]}
          referenceLine={{ value: budget.amount, label: `Budget ${money(budget.amount)}`, overTone: "danger" }}
          xBand={
            overOn !== undefined
              ? { from: overOn, to: last, tone: "danger", label: compact ? undefined : `Over budget · ${overDays} days` }
              : undefined
          }
          annotations={pins.map((pin) => ({
            index: pin.index,
            label: compact ? "" : pin.spike.agent,
            value: `+${money(pin.extra)}`,
            tone: pin.spike.status === "open" ? "danger" : "neutral",
          }))}
        />
      </Card>

      <div className={cx("layout-split", styles.bottom)}>
        {views.length && view ? (
          <Card className={styles.splitCard} aria-labelledby={`${titleId}-split`}>
            <div className={styles.cardHeadRow}>
              <div className={styles.cardHeadText}>
                <h3 id={`${titleId}-split`} className={styles.cardTitle}>
                  Where it went
                </h3>
                {splitText ? <p className={styles.cardSubtitle}>{splitText}</p> : null}
              </div>
              {views.length > 1 ? (
                <SegmentedControl
                  size="sm"
                  ariaLabel="Split by"
                  items={views.map((by) => ({ value: by, label: SPLIT_LABEL[by] }))}
                  value={view}
                  onChange={(value) => onSplitChange?.(value as AgentSpendSplitBy)}
                />
              ) : null}
            </div>
            <BarList
              label={`Spend by ${SPLIT_LABEL[view].toLowerCase()}`}
              scale="total"
              goodWhen="lower"
              valueFormatter={money}
              data={rows.map((row) => ({ label: row.label, value: row.value, previous: row.previous, meta: row.meta }))}
            />
          </Card>
        ) : null}

        {spikes.length ? (
          <Card className={styles.spikesCard} title="Spikes worth a look" description={spikesSubtitle} headingLevel={3} flush>
            <ListView
              label="Spikes worth a look"
              flush
              interaction={onReviewSpike ? "drill" : "none"}
              onOpen={(id) => onReviewSpike?.(id)}
              onAction={(id, action) => {
                if (action === "expected") onMarkExpected?.(id);
              }}
              items={spikes.map((spike) => ({
                id: spike.id,
                primary: `${spike.day} · ${spike.agent}`,
                badge: SPIKE_STATUS[spike.status].label,
                badgeTone: SPIKE_STATUS[spike.status].tone,
                secondary: spike.cause,
                value: money(spike.amount),
                meta: `usual ${money(spike.usual)}`,
                // Compact rows have no room for a button; the drill opens the spike, where it can be marked.
                actions:
                  spike.status === "open" && onMarkExpected && !compact
                    ? [{ id: "expected", label: "Mark expected" }]
                    : undefined,
              }))}
            />
            {spikesFooter ? <p className={styles.footer}>{spikesFooter}</p> : null}
          </Card>
        ) : null}
      </div>
    </section>
  );
}
