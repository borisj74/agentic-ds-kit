"use client";

import { useId, useMemo } from "react";
import { Clock } from "lucide-react";
import { ActivityFeed } from "../ActivityFeed";
import { timeOf } from "../ActivityFeed/activityFeed.logic";
import { Badge } from "../Badge";
import type { BadgeTone } from "../Badge/Badge.types";
import { Card } from "../Card";
import { InsightCard } from "../InsightCard";
import { LineChart } from "../LineChart";
import { ListView } from "../ListView";
import { Scorecard } from "../Scorecard";
import { ICON_STROKE } from "../../lib/icon";
import { cx } from "../shared/cx";
import { nisthaAttr } from "../shared/inspect";
import { useKitLabels } from "../shared/labels";
import type { AnomalyDetailProps, AnomalySeverity, AnomalyStatus, AnomalyVerdict } from "./AnomalyDetail.types";
import styles from "./AnomalyDetail.module.css";

export type {
  AnomalyDetailProps,
  AnomalyStatus,
  AnomalySeverity,
  AnomalyConfidence,
  AnomalyVerdict,
  AnomalyChart,
  AnomalyImpact,
  AnomalyCause,
  AnomalyAlternative,
  AnomalyDeadline,
} from "./AnomalyDetail.types";

const STATUS_TONE: Record<AnomalyStatus, BadgeTone> = {
  open: "warning",
  fixing: "info",
  resolved: "success",
  dismissed: "neutral",
};

const SEVERITY_TONE: Record<AnomalySeverity, BadgeTone> = {
  high: "danger",
  medium: "warning",
  low: "neutral",
};

const VERDICT_TONE: Record<AnomalyVerdict, BadgeTone> = {
  "ruled-out": "neutral",
  unverified: "warning",
};

/** The most impact figures one row holds. */
export const MAX_IMPACT = 4;

/** ListView action id for Check now on an unverified row. */
const CHECK_NOW = "check-now";

/**
 * Block: one metric anomaly an agent flagged, read as a case file. The anomaly in words with its
 * status and severity, and one plain deadline; a What happened Card (LineChart with numbered key
 * moments and plain impact Scorecards); a "What <agent> considered" Card holding the likely cause
 * (a warning InsightCard with its confidence in words, the evidence it rests on by number, and
 * Review fix / Not the cause) above the causes ruled out or not checked yet; beside them the
 * evidence, oldest first and numbered (ActivityFeed history). The fix itself is decided elsewhere.
 */
export function AnomalyDetail(props: AnomalyDetailProps) {
  const {
    title,
    lead,
    deadline,
    status = "open",
    severity,
    chart,
    impact = [],
    cause,
    evidence,
    alternatives,
    agent,
    onReviewFix,
    onRejectCause,
    onCheckAlternative,
    className,
    ref,
    ...rest
  } = props;
  const labels = useKitLabels();
  const titleId = useId();
  const open = status === "open";
  const figures = impact.slice(0, MAX_IMPACT);
  const confidence = cause
    ? [labels.anomalyConfidence(cause.confidence), cause.confidenceNote].filter(Boolean).join(" · ")
    : undefined;

  // Evidence steps: 1 for the oldest event, as the Evidence rail numbers them.
  const steps = useMemo(() => {
    const ordered = [...(evidence ?? [])].sort((a, b) => timeOf(a) - timeOf(b));
    return new Map(ordered.map((event, index) => [event.id, { n: index + 1, tone: event.status?.tone }]));
  }, [evidence]);
  const span = useMemo(() => {
    if (!evidence || evidence.length < 2) return undefined;
    const times = evidence.map(timeOf).filter(Number.isFinite);
    return times.length > 1 ? (Math.max(...times) - Math.min(...times)) / 60_000 : undefined;
  }, [evidence]);
  const cited = (cause?.evidenceIds ?? []).flatMap((id) => {
    const step = steps.get(id);
    return step ? [step] : [];
  });

  const ruledOut = alternatives?.filter((item) => item.verdict === "ruled-out").length ?? 0;
  const unverified = alternatives?.filter((item) => item.verdict === "unverified").length ?? 0;
  const counts = labels.anomalyConsideredCount(cause ? 1 : 0, ruledOut, unverified);

  const description =
    cause && cited.length ? (
      <>
        {cause.description}
        <span className={styles.backedBy}>
          {labels.anomalyBackedBy}{" "}
          {cited.map((step) => (
            <span
              key={step.n}
              className={cx(
                styles.step,
                step.tone === "danger" && styles.stepDanger,
                step.tone === "warning" && styles.stepWarning,
                step.tone !== "danger" && step.tone !== "warning" && step.n === steps.size && styles.stepLatest,
              )}
            >
              {step.n}
            </span>
          ))}
        </span>
      </>
    ) : (
      cause?.description
    );

  return (
    <section
      {...rest} {...nisthaAttr("anomalydetail", rest)}
      ref={ref}
      className={cx(styles.root, className)}
      aria-labelledby={titleId}
    >
      <header className={styles.head}>
        <div className={styles.titleRow}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          <span className={styles.badges}>
            <Badge tone={STATUS_TONE[status]}>{labels.anomalyStatus(status)}</Badge>
            {severity ? <Badge tone={SEVERITY_TONE[severity]}>{labels.anomalySeverity(severity)}</Badge> : null}
          </span>
        </div>
        {lead ? <p className={styles.lead}>{lead}</p> : null}
        {deadline ? (
          <p className={styles.deadline}>
            <Clock aria-hidden="true" size={16} strokeWidth={ICON_STROKE} className={styles.deadlineIcon} />
            <span>
              <span className={styles.srOnly}>{labels.anomalyDeadline}: </span>
              <strong className={styles.deadlineLabel}>{deadline.label}</strong>
              {deadline.note ? ` · ${deadline.note}` : null}
            </span>
          </p>
        ) : null}
      </header>

      <div className={cx("layout-split--primary", styles.columns)}>
        <div className={styles.main}>
          <Card title={labels.anomalyWhatHappened} description={chart.description} headingLevel={3}>
            {/* Directly in the Card body, so the chart drops its own frame. */}
            <LineChart
              variant="line"
              labels={chart.labels}
              series={chart.series}
              tooltipNote={chart.tooltipNote}
              referenceLine={chart.referenceLine}
              markers={chart.markers}
              fillBetween={chart.fillBetween}
              xBand={chart.xBand}
              annotations={chart.annotations}
              gridValues={chart.gridValues}
              legend={chart.legend}
            />
            {figures.length > 0 ? (
              <div className={styles.impact}>
                {figures.map((figure) => (
                  <Scorecard key={figure.id} label={figure.label} value={figure.value} size="sm" appearance="plain" />
                ))}
              </div>
            ) : null}
          </Card>

          <Card
            className={styles.considered}
            title={labels.anomalyConsidered(agent)}
            description={counts || undefined}
            headingLevel={3}
            flush
          >
            {/* One stack: the cause panel meets the rows under it, split by a rule. */}
            <div className={styles.consideredBody}>
              <InsightCard
                className={cx(styles.cause, cause && styles.causeLikely)}
                size="lg"
                tone={cause ? "warning" : "neutral"}
                eyebrow={labels.anomalyLikelyCause}
                title={cause ? cause.title : labels.anomalyNoCause}
                description={description}
                confidence={confidence}
                source={cause?.source}
                primaryAction={cause && open && onReviewFix ? { label: labels.anomalyReviewFix, onClick: onReviewFix } : undefined}
                secondaryAction={cause && open && onRejectCause ? { label: labels.anomalyNotTheCause, onClick: onRejectCause } : undefined}
              />
              {alternatives?.length ? (
                <ListView
                  label={labels.anomalyRuledOut}
                  size="sm"
                  flush
                  onAction={(itemId, actionId) => {
                    if (actionId === CHECK_NOW) onCheckAlternative?.(itemId);
                  }}
                  items={alternatives.map((item) => ({
                    id: item.id,
                    primary: item.label,
                    secondary: item.detail,
                    badge: labels.anomalyVerdict(item.verdict),
                    badgeTone: VERDICT_TONE[item.verdict],
                    muted: item.verdict === "ruled-out",
                    primaryAction:
                      item.verdict === "unverified" && open && onCheckAlternative
                        ? { id: CHECK_NOW, label: labels.anomalyCheckNow, actionLabel: `${labels.anomalyCheckNow} ${item.label}` }
                        : undefined,
                  }))}
                />
              ) : null}
            </div>
          </Card>
        </div>

        {evidence?.length ? (
          <div className={styles.side}>
            <ActivityFeed
              variant="history"
              order="oldest"
              numbered
              title={labels.anomalyEvidence}
              description={span !== undefined ? labels.anomalyEvidenceSpan(span) : undefined}
              events={evidence}
            />
          </div>
        ) : null}
      </div>
    </section>
  );
}
