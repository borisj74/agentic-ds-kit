"use client";

import { useId, useState } from "react";
import { ArrowRight, ChevronDown } from "lucide-react";
import { ICON_STROKE } from "../../lib/icon";
import { Alert } from "../Alert";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { CardFooter } from "../Card/CardFooter";
import { DataTable } from "../DataTable";
import type { DataTableColumn, DataTableRow } from "../DataTable";
import { FilterBar } from "../FilterBar";
import { Progress } from "../Progress";
import { RadioGroup } from "../RadioGroup";
import { Scoreboard } from "../Scoreboard";
import type { ScorecardProps } from "../Scorecard";
import { SegmentedControl } from "../SegmentedControl";
import { cx } from "../shared/cx";
import { nisthaAttr } from "../shared/inspect";
import {
  RESULT_LABEL,
  changedPhrase,
  costChange,
  distinct,
  groupByReason,
  groupChanges,
  improvements,
  isChange,
  money,
  ms,
  percent,
  regressions,
  reviewState,
  scoreChange,
  signed,
  unreviewedRegressions,
  viewCases,
} from "./evalSuite.logic";
import type { ReasonGroup } from "./evalSuite.logic";
import type { EvalCase, EvalCaseRun, EvalResult, EvalSuiteProps, EvalView } from "./EvalSuite.types";
import styles from "./EvalSuite.module.css";
import { ShimmerText } from "../ShimmerText";

export type {
  EvalSuiteProps,
  EvalCase,
  EvalCaseRun,
  EvalReason,
  EvalMetrics,
  EvalVersion,
  EvalResult,
  EvalView,
  EvalStatus,
} from "./EvalSuite.types";

const RESULT_TONE: Record<EvalResult, "success" | "danger" | "warning"> = { pass: "success", fail: "danger", error: "warning" };
const VIEWS: { value: EvalView; label: string }[] = [
  { value: "changed", label: "Changed" },
  { value: "regressions", label: "Regressions" },
  { value: "improvements", label: "Improvements" },
  { value: "all", label: "All" },
];
const REVIEW_LABEL = { review: "To review", accepted: "Accepted", flagged: "Flagged" } as const;
const ANY = "__any";

type FilterKey = "tag" | "dataset";

function plural(count: number, one: string, many = `${one}s`) {
  return `${count} ${count === 1 ? one : many}`;
}

/**
 * Block: a candidate agent version against the baseline on a fixed set of test cases, before it
 * ships. Pass rate, cost and latency side by side; regressions grouped by what the grader said, each
 * group one decision; a case opens in place under its row with both replies.
 */
export function EvalSuite({
  title = "Eval run",
  baseline,
  candidate,
  cases,
  view: viewProp,
  onViewChange,
  onPromote,
  onRerun,
  onAcceptExpected,
  onFlag,
  status = "done",
  progress = 0,
  errorMessage = "The run stopped before every case finished.",
  currency = "USD",
  showSummary = true,
  className,
  ref,
  ...rest
}: EvalSuiteProps) {
  const base = useId();
  const titleId = `${base}-title`;
  const blockerId = `${base}-blocker`;
  const [innerView, setInnerView] = useState<EvalView>("regressions");
  const [filters, setFilters] = useState<{ tag?: string; dataset?: string }>({});
  const [openFilter, setOpenFilter] = useState<FilterKey | undefined>();
  const [openId, setOpenId] = useState<string | null>(null);
  const view = viewProp ?? innerView;
  const shown = viewCases(cases, view, filters);
  const regressed = regressions(cases);
  const unreviewed = unreviewedRegressions(cases);
  const reviewedCount = regressed.length - unreviewed.length;
  const grouped = view === "regressions" || view === "changed";
  const openTableCase = !grouped ? (shown.find((x) => x.id === openId) ?? null) : null;
  // Groups for the Regressions and Changed views follow the filters; the footer counts every reason still open.
  const groups = view === "regressions" ? groupByReason(shown) : view === "changed" ? groupChanges(shown) : [];
  // Changed ends on one quiet row for the cases that gave the same result with both versions.
  const filtered = view === "changed" ? viewCases(cases, "all", filters).length : 0;
  const same = filtered - shown.length;
  const openReasons = groupByReason(cases).filter((g) => g.unreviewed.length > 0).length;
  const running = status === "running";
  const done = Math.round(progress * cases.length);

  function setView(next: EvalView) {
    if (viewProp === undefined) setInnerView(next);
    onViewChange?.(next);
  }

  const b = baseline.metrics;
  const c = candidate.metrics;
  const passDelta = (c.passRate - b.passRate) * 100;
  const costDelta = c.avgCost - b.avgCost;
  const latencyDelta = c.p50LatencyMs - b.p50LatencyMs;
  const direction = (d: number) => (d > 0 ? "up" : d < 0 ? "down" : "flat") as ScorecardProps["trend"];
  // goodWhen makes Scorecard say Better or Worse, so a cost rise never reads as good news by colour.
  const metrics: ScorecardProps[] = [
    {
      label: "Pass rate",
      value: percent(c.passRate),
      delta: `${signed(passDelta, 1)} pts`,
      trend: direction(passDelta),
      goodWhen: "up",
      hint: `vs ${baseline.label} ${percent(b.passRate)}`,
      size: "sm",
    },
    {
      label: "Average cost per case",
      value: money(c.avgCost, currency),
      delta: `${signed((costDelta / (b.avgCost || 1)) * 100, 0)}%`,
      trend: direction(costDelta),
      goodWhen: "down",
      hint: `vs ${baseline.label} ${money(b.avgCost, currency)}`,
      size: "sm",
    },
    {
      label: "p50 latency",
      value: ms(c.p50LatencyMs),
      delta: `${signed((latencyDelta / (b.p50LatencyMs || 1)) * 100, 0)}%`,
      trend: direction(latencyDelta),
      goodWhen: "down",
      hint: `vs ${baseline.label} ${ms(b.p50LatencyMs)}`,
      size: "sm",
    },
  ];
  // The view tabs carry the counts, so there is no separate Regressions tile.
  const viewCount: Record<EvalView, number> = { changed: cases.filter(isChange).length, regressions: regressed.length, improvements: improvements(cases).length, all: cases.length };
  const viewItems = VIEWS.map((v) => ({ value: v.value, label: `${v.label} ${viewCount[v.value]}` }));

  const filterOptions: Record<FilterKey, { label: string; values: string[] }> = {
    tag: { label: "Tag", values: distinct(cases.flatMap((x) => x.tags ?? [])) },
    dataset: { label: "Dataset", values: distinct(cases.map((x) => x.dataset).filter((d): d is string => Boolean(d))) },
  };

  // Tags stay a filter and show in the open case, so the row keeps to the decision.
  const columns: DataTableColumn[] = [
    { key: "name", header: "Case" },
    { key: "baseline", header: baseline.label },
    { key: "candidate", header: candidate.label },
    // The change columns are candidate minus baseline; the score keeps its scale ("of 1").
    { key: "score", header: "Score change", type: "number" },
    { key: "cost", header: "Cost change", type: "number" },
    { key: "review", header: "Review" },
    { key: "open", header: "Details" },
  ];

  const rows: DataTableRow[] = shown.map((x) => {
    const review = reviewState(x);
    return {
      id: x.id,
      name: x.name,
      baseline: { type: "badge", label: RESULT_LABEL[x.baseline.result], tone: RESULT_TONE[x.baseline.result] },
      candidate: { type: "badge", label: RESULT_LABEL[x.candidate.result], tone: RESULT_TONE[x.candidate.result] },
      score: scoreChange(x),
      cost: costChange(x, currency),
      review: review ? REVIEW_LABEL[review] : "—",
      open: {
        type: "actions",
        label: `Details for ${x.name}`,
        actions: [{ label: openId === x.id ? "Close" : "Open", ariaLabel: `${openId === x.id ? "Close" : "Open"} ${x.name}`, appearance: "ghost", mode: "neutral", onClick: () => setOpenId(openId === x.id ? null : x.id) }],
      },
    };
  });

  const blocker = running
    ? "Wait for the run to finish."
    : status === "error"
      ? "Re-run the suite first."
      : unreviewed.length > 0
        ? `${plural(unreviewed.length, "regression")} left to review, in ${plural(openReasons, "reason")}`
        : "";

  const emptyMessage =
    view === "changed"
      ? `No cases changed: ${baseline.label} and ${candidate.label} gave the same result on every case.`
      : view === "regressions"
      ? `No regressions: every case that passed in ${baseline.label} still passes.`
      : view === "improvements"
        ? "No improvements in this run."
        : "No cases match these filters.";

  return (
    <section
      {...rest}
      {...nisthaAttr("evalsuite", rest)}
      ref={ref}
      className={cx(styles.root, className)}
      aria-labelledby={titleId}
      aria-busy={running || undefined}
    >
      <header className={styles.head}>
        <div className={styles.heading}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          <p className={styles.versions}>
            {`${baseline.label} baseline · ${candidate.label} candidate · ${plural(cases.length, "case")}`}
          </p>
        </div>
        {showSummary && regressed.length > 0 && !running ? (
          <div className={styles.reviewed}>
            <p className={styles.reviewedText}>
              <span className={styles.reviewedCount}>{`${reviewedCount} of ${regressed.length}`}</span>
              {` ${regressed.length === 1 ? "regression" : "regressions"} reviewed`}
            </p>
            <Progress
              className={styles.reviewedBar}
              size="sm"
              value={Math.round((reviewedCount / regressed.length) * 100)}
              ariaLabel="Regressions reviewed"
            />
          </div>
        ) : null}
      </header>

      {running ? (
        <div className={styles.progress}>
          <Progress size="sm" value={Math.round(progress * 100)} ariaLabel="Eval progress" />
          <span className={styles.progressText} role="status">
            <ShimmerText className={styles.liveWord}>{`Running ${done} of ${cases.length} cases`}</ShimmerText>
          </span>
        </div>
      ) : null}
      {status === "error" ? <Alert variant="danger" title="Run failed">{errorMessage}</Alert> : null}

      {showSummary ? <Scoreboard items={metrics} aria-label={`${candidate.label} against ${baseline.label}`} /> : null}

      <div className={styles.controls}>
        <SegmentedControl size="sm" ariaLabel="Show cases" items={viewItems} value={view} onChange={(v) => setView(v as EvalView)} />
        <FilterBar
          size="sm"
          ariaLabel="Filter cases"
          filters={(["tag", "dataset"] as FilterKey[]).map((key) => ({ id: key, label: filterOptions[key].label, value: filters[key] }))}
          openId={openFilter}
          onFilterClick={(id) => setOpenFilter((current) => (current === id ? undefined : (id as FilterKey)))}
          renderOptions={(id) => {
            const key = id as FilterKey;
            return (
              <RadioGroup
                name={`${base}-${key}`}
                legend={filterOptions[key].label}
                size="sm"
                options={[{ value: ANY, label: "Any" }, ...filterOptions[key].values.map((v) => ({ value: v, label: v }))]}
                value={filters[key] ?? ANY}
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
      </div>
      
      {grouped && groups.length > 0 ? (
        <ul className={styles.groups} aria-label={view === "changed" ? "Changed cases by reason" : "Regressions by reason"}>
          {groups.map((group, index) => (
            <ReasonGroupItem
              key={`${group.change}-${group.key || "other"}`}
              showChange={view === "changed"}
              id={`${base}-group-${index}`}
              group={group}
              openId={openId}
              onToggle={(id) => setOpenId(openId === id ? null : id)}
              currency={currency}
              baselineLabel={baseline.label}
              candidateLabel={candidate.label}
              onAcceptExpected={onAcceptExpected}
              onFlag={onFlag}
            />
          ))}
          {view === "changed" && same > 0 ? (
            <li className={styles.same}>
              <p className={styles.sameText}>{`${plural(same, "case")} gave the same result with ${baseline.label} and ${candidate.label}`}</p>
              <Button size="sm" appearance="ghost" mode="neutral" iconEnd="ChevronDown" onClick={() => setView("all")}>
                {`Show all ${filtered}`}
              </Button>
            </li>
          ) : null}
        </ul>
      ) : (
        <>
          <DataTable
            className={styles.table}
            ariaLabel={`Cases, ${VIEWS.find((v) => v.value === view)?.label.toLowerCase()} first`}
            toolbar={false}
            cellSize="sm"
            columns={columns}
            rows={rows}
            emptyMessage={emptyMessage}
          />
          {/* DataTable has no row detail, so in these views the open case sits right under the table. */}
          {openTableCase ? (
            <section className={styles.tableCase} aria-labelledby={`${base}-table-case`}>
              <h3 id={`${base}-table-case`} className={styles.tableCaseTitle}>
                {openTableCase.name}
              </h3>
              <CaseDetail
                c={openTableCase}
                baselineLabel={baseline.label}
                candidateLabel={candidate.label}
                onAcceptExpected={onAcceptExpected}
                onFlag={onFlag}
              />
            </section>
          ) : null}
        </>
      )}

      {/* Without the summary the footer is only its buttons, and none at all when there are none. */}
      {showSummary || onRerun || onPromote ? (
        <CardFooter
          className={styles.footer}
          start={
            showSummary || blocker ? (
              blocker ? (
                <span id={blockerId} className={styles.blocker}>
                  {blocker}
                </span>
              ) : (
                <span className={styles.blocker}>{`${candidate.label} is ready to replace ${baseline.label}.`}</span>
              )
            ) : undefined
          }
          end={
            <>
              {onRerun ? (
                <Button appearance="outline" mode="neutral" iconStart="RotateCcw" disabled={running} onClick={onRerun}>
                  Re-run
                </Button>
              ) : null}
              {onPromote ? (
                <Button
                  appearance="solid"
                  mode="primary"
                  disabled={Boolean(blocker)}
                  aria-describedby={blocker ? blockerId : undefined}
                  onClick={onPromote}
                >
                  {`Promote ${candidate.label}`}
                </Button>
              ) : null}
            </>
          }
        />
      ) : null}

    </section>
  );
}

interface CaseShared {
  baselineLabel: string;
  candidateLabel: string;
  onAcceptExpected?: (id: string) => void;
  onFlag?: (id: string) => void;
}

/** One reason: its label, summary and the group decision, then its cases, each opening in place. In Changed, "Got worse" or "Got better" above the label. */
function ReasonGroupItem({
  id,
  group,
  openId,
  onToggle,
  currency,
  showChange = false,
  ...shared
}: CaseShared & { id: string; group: ReasonGroup; openId: string | null; onToggle: (id: string) => void; currency: string; showChange?: boolean }) {
  const { onAcceptExpected, onFlag } = shared;
  const left = group.unreviewed.length;
  const titleId = `${id}-title`;
  return (
    <li className={styles.group}>
      <section aria-labelledby={titleId}>
        <div className={styles.groupHead}>
          <div className={styles.groupText}>
            {showChange ? <p className={styles.groupChange}>{group.change === "worse" ? "Got worse" : "Got better"}</p> : null}
            <h3 id={titleId} className={styles.groupTitle}>
              {group.label}
              <span className={styles.groupCount}>{` · ${plural(group.cases.length, "case")}`}</span>
            </h3>
            {group.summary ? <p className={styles.groupSummary}>{group.summary}</p> : null}
          </div>
          {left > 0 && (onFlag || onAcceptExpected) ? (
            <span className={styles.groupActions}>
              {onFlag ? (
                <Button size="sm" appearance="outline" mode="neutral" iconStart="Flag" onClick={() => group.unreviewed.forEach((c) => onFlag(c.id))}>
                  {`Flag ${left}`}
                </Button>
              ) : null}
              {onAcceptExpected ? (
                <Button size="sm" appearance="outline" mode="neutral" iconStart="Check" onClick={() => group.unreviewed.forEach((c) => onAcceptExpected(c.id))}>
                  {`Accept ${left} as expected`}
                </Button>
              ) : null}
            </span>
          ) : null}
        </div>
        <ul className={styles.cases} aria-label={`${group.label}: cases`}>
          {group.cases.map((c, index) => {
            const open = c.id === openId;
            const rowId = `${id}-row-${index}`;
            const panelId = `${id}-panel-${index}`;
            const review = reviewState(c);
            return (
              <li key={c.id} className={styles.case}>
                <button
                  type="button"
                  id={rowId}
                  className={styles.row}
                  aria-expanded={open}
                  aria-controls={panelId}
                  onClick={() => onToggle(c.id)}
                >
                  <span className={styles.name}>{c.name}</span>
                  <span className={styles.base}>
                    <span className={styles.srOnly}>{`${shared.baselineLabel} `}</span>
                    {RESULT_LABEL[c.baseline.result]}
                  </span>
                  <ArrowRight size={16} strokeWidth={ICON_STROKE} className={styles.arrow} aria-hidden="true" />
                  <span className={styles.cand}>
                    <span className={styles.srOnly}>{`${shared.candidateLabel} `}</span>
                    <Badge tone={RESULT_TONE[c.candidate.result]} size="sm">
                      {RESULT_LABEL[c.candidate.result]}
                    </Badge>
                  </span>
                  <span className={styles.change}>
                    <span className={styles.score}>{scoreChange(c)}</span>
                    <span className={styles.sep} aria-hidden="true">
                      {" · "}
                    </span>
                    <span className={styles.cost}>{costChange(c, currency)}</span>
                  </span>
                  <span className={styles.review}>
                    {review ? (
                      <Badge tone="neutral" size="sm">
                        {REVIEW_LABEL[review]}
                      </Badge>
                    ) : null}
                  </span>
                  <span className={styles.toggle}>
                    {open ? "Close" : "Open"}
                    <ChevronDown size={16} strokeWidth={ICON_STROKE} className={styles.chevron} aria-hidden="true" />
                  </span>
                </button>
                <div id={panelId} role="region" aria-labelledby={rowId} className={cx(styles.panel, open && styles.panelOpen)}>
                  <div className={styles.panelInner}>{open ? <CaseDetail c={c} {...shared} /> : null}</div>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </li>
  );
}

/** The open case: the grader note, both replies with the changed phrase marked, where it comes from, and the review. */
function CaseDetail({ c, baselineLabel, candidateLabel, onAcceptExpected, onFlag }: CaseShared & { c: EvalCase }) {
  const phrase = changedPhrase(c.baseline.output, c.candidate.output);
  const meta = [c.dataset ? `Dataset ${c.dataset}` : "", c.tags?.length ? `tag ${c.tags.join(", ")}` : "", `case ${c.id}`].filter(Boolean).join(" · ");
  return (
    <div className={styles.detail}>
      {c.graderNote ? (
        <div className={styles.detailSection}>
          <h4 className={styles.sectionTitle}>Grader note</h4>
          <p className={styles.note}>{c.graderNote}</p>
        </div>
      ) : null}
      <div className={styles.compare}>
        <Reply label={baselineLabel} run={c.baseline} parts={phrase.before} />
        <Reply label={candidateLabel} run={c.candidate} parts={phrase.after} />
      </div>
      <div className={styles.caseFoot}>
        <p className={styles.meta}>{meta}</p>
        {onFlag || onAcceptExpected ? (
          <span className={styles.caseActions}>
            {onFlag ? (
              <Button size="sm" appearance="outline" mode="neutral" iconStart="Flag" disabled={c.flagged} onClick={() => onFlag(c.id)}>
                {c.flagged ? "Flagged" : "Flag case"}
              </Button>
            ) : null}
            {onAcceptExpected ? (
              <Button size="sm" appearance="outline" mode="neutral" iconStart="Check" disabled={c.accepted} onClick={() => onAcceptExpected(c.id)}>
                {c.accepted ? "Accepted as expected" : "Accept as new expected"}
              </Button>
            ) : null}
          </span>
        ) : null}
      </div>
    </div>
  );
}

/** One version's reply: "v13 · Fail · 0.29" over the reply, the changed phrase in strong type. */
function Reply({ label, run, parts }: { label: string; run: EvalCaseRun; parts: { text: string; changed: boolean }[] }) {
  return (
    <div className={styles.reply}>
      <p className={styles.replyHead}>
        {`${label} · `}
        <span className={cx(run.result !== "pass" && styles[`result_${run.result}`])}>{RESULT_LABEL[run.result]}</span>
        {run.score !== undefined ? ` · ${run.score.toFixed(2)}` : ""}
      </p>
      <p className={cx(styles.replyText, run.result !== "pass" && styles.replyTextChanged)}>
        {parts.map((part, i) =>
          part.changed ? (
            <strong key={i} className={styles.changed}>
              {part.text}
            </strong>
          ) : (
            <span key={i}>{part.text}</span>
          ),
        )}
      </p>
    </div>
  );
}
