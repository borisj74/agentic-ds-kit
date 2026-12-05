"use client";

import { useId } from "react";
import { ActivityFeed } from "../ActivityFeed";
import { Badge } from "../Badge";
import type { BadgeTone } from "../Badge/Badge.types";
import { Card } from "../Card";
import { InsightCard } from "../InsightCard";
import { LineChart } from "../LineChart";
import { ListView } from "../ListView";
import { Scorecard } from "../Scorecard";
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

/**
 * Block: one metric anomaly an agent flagged. The anomaly in words with its status and severity;
 * a What happened Card (LineChart and plain impact Scorecards); the likely cause as a large
 * warning InsightCard with its confidence in words and Review fix (outline neutral) /
 * Not the cause (ghost neutral), md in the card footer, so the page keeps its own one primary; beside them the evidence (ActivityFeed history) and the causes checked and
 * ruled out (ListView with a verdict Badge). The fix itself is decided elsewhere (PlanReview).
 */
export function AnomalyDetail(props: AnomalyDetailProps) {
  const {
    title,
    lead,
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
    className,
    ref,
    ...rest
  } = props;
  const labels = useKitLabels();
  const titleId = useId();
  const open = status === "open";
  const figures = impact.slice(0, MAX_IMPACT);
  const eyebrow = agent ? `${labels.anomalyLikelyCause} · ${agent}` : labels.anomalyLikelyCause;
  const confidence = cause
    ? [labels.anomalyConfidence(cause.confidence), cause.confidenceNote].filter(Boolean).join(" · ")
    : undefined;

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
            />
            {figures.length > 0 ? (
              <div className={styles.impact}>
                {figures.map((figure) => (
                  <Scorecard key={figure.id} label={figure.label} value={figure.value} size="sm" appearance="plain" />
                ))}
              </div>
            ) : null}
          </Card>

          <InsightCard
            className={styles.cause}
            size="lg"
            tone={cause ? "warning" : "neutral"}
            eyebrow={eyebrow}
            title={cause ? cause.title : labels.anomalyNoCause}
            description={cause?.description}
            confidence={confidence}
            source={cause?.source}
            primaryAction={cause && open && onReviewFix ? { label: labels.anomalyReviewFix, onClick: onReviewFix } : undefined}
            secondaryAction={cause && open && onRejectCause ? { label: labels.anomalyNotTheCause, onClick: onRejectCause } : undefined}
          />
        </div>

        {evidence?.length || alternatives?.length ? (
          <div className={styles.side}>
            {evidence?.length ? <ActivityFeed variant="history" title={labels.anomalyEvidence} events={evidence} /> : null}
            {alternatives?.length ? (
              <Card title={labels.anomalyRuledOut} headingLevel={3} size="sm" flush>
                <ListView
                  label={labels.anomalyRuledOut}
                  size="sm"
                  items={alternatives.map((item) => ({
                    id: item.id,
                    primary: item.label,
                    secondary: item.detail,
                    badge: labels.anomalyVerdict(item.verdict),
                    badgeTone: VERDICT_TONE[item.verdict],
                  }))}
                />
              </Card>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
