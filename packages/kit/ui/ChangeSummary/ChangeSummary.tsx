"use client";

import { useId } from "react";
import { ArrowRight, TrendingUp } from "lucide-react";
import { ICON_STROKE } from "../../lib/icon";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { CardFooter } from "../Card/CardFooter";
import { Delta, type DeltaTone } from "../Delta";
import { Empty } from "../Empty";
import { Skeleton } from "../Skeleton";
import { LoadError } from "../LoadError";
import { cx } from "../shared/cx";
import type { ChangeItem, ChangeSentiment, ChangeSummaryProps } from "./ChangeSummary.types";
import { groupBySentiment } from "./changeSummary.logic";
import styles from "./ChangeSummary.module.css";
import { nisthaAttr } from "../shared/inspect";

export type { ChangeSummaryProps, ChangeItem, ChangeDirection, ChangeSentiment, ChangeGroupBy } from "./ChangeSummary.types";

const DIRECTION_WORD = { up: "up", down: "down", flat: "unchanged" } as const;
/** Colour follows the sentiment set per metric, never the direction: churn going down stays green. */
const SENTIMENT_TONE: Record<ChangeSentiment, DeltaTone> = { good: "success", bad: "danger", neutral: "neutral" };
/**
 * A compact "what moved" card for a period: each metric shows before → after and a delta. Good and bad
 * are set per metric, and direction and sentiment are always spelled out, never colour alone. An optional
 * summary sentence leads, rows can be grouped into Better and Worse, and each row can carry a one-line why.
 */
export function ChangeSummary({
  title = "What moved",
  period,
  items,
  summary,
  groupBy,
  onViewAll,
  viewAllLabel = "View full report",
  onAsk,
  emptyTitle = "Nothing to compare yet",
  emptyDescription = "Changes show after two full periods of data.",
  loading = false,
  error,
  onRetry,
  layout = "list",
  className,
  ref,
  ...rest
}: ChangeSummaryProps) {
  const titleId = useId();
  const groupId = useId();
  const hasItems = items.length > 0;
  const ready = !loading && !error;
  const showPeriod = Boolean(period) && ready && (hasItems || Boolean(summary));
  const showActions = ready && (hasItems || Boolean(summary)) && (onViewAll || onAsk);

  if (layout === "strip") {
    return (
      <section {...rest} {...nisthaAttr("changesummary", rest)} ref={ref} className={cx(styles.strip, className)} aria-labelledby={titleId} aria-busy={loading || undefined}>
        <header className={styles.stripLead}>
          <h3 id={titleId} className={styles.stripTitle}>
            {title}
          </h3>
          {showPeriod ? <span className={styles.period}>{period}</span> : null}
        </header>
        {loading ? (
          <div className={styles.stripList}>
            {[0, 1, 2, 3].map((cell) => (
              <div key={cell} className={styles.stripItem}>
                <Skeleton width="60%" size="sm" />
                <Skeleton width="45%" size="sm" />
              </div>
            ))}
          </div>
        ) : error ? (
          <LoadError message={error} onRetry={onRetry} size="sm" />
        ) : !hasItems ? (
          <p className={styles.stripEmpty}>{summary ?? emptyDescription}</p>
        ) : (
          <ul className={styles.stripList} aria-labelledby={titleId}>
            {items.map((item) => (
              <StripItem key={item.id} item={item} />
            ))}
          </ul>
        )}
      </section>
    );
  }

  if (layout === "compact") {
    return (
      <section {...rest} {...nisthaAttr("changesummary", rest)} ref={ref} className={cx(styles.card, styles.compact, className)} aria-labelledby={titleId} aria-busy={loading || undefined}>
        <header className={styles.header}>
          <TrendingUp size={16} strokeWidth={ICON_STROKE} className={styles.compactIcon} aria-hidden="true" />
          <h3 id={titleId} className={styles.title}>
            {title}
          </h3>
          {showPeriod ? <span className={styles.period}>{period}</span> : null}
        </header>
        {loading ? (
          <div className={styles.compactList}>
            {[0, 1, 2, 3].map((cell) => (
              <div key={cell} className={styles.compactItem}>
                <Skeleton width="60%" size="sm" />
                <Skeleton width="45%" size="sm" />
              </div>
            ))}
          </div>
        ) : error ? (
          <LoadError message={error} onRetry={onRetry} size="sm" />
        ) : !hasItems ? (
          <p className={styles.stripEmpty}>{summary ?? emptyDescription}</p>
        ) : (
          <ul className={styles.compactList} aria-labelledby={titleId}>
            {items.map((item) => (
              <CompactItem key={item.id} item={item} />
            ))}
          </ul>
        )}
      </section>
    );
  }

  return (
    <section {...rest} {...nisthaAttr("changesummary", rest)} ref={ref} className={cx(styles.card, className)} aria-labelledby={titleId} aria-busy={loading || undefined}>
      <header className={styles.header}>
        <h3 id={titleId} className={styles.title}>
          {title}
        </h3>
        {showPeriod ? <span className={styles.period}>{period}</span> : null}
      </header>

      {loading ? (
        <div className={styles.loading}>
          {[0, 1, 2].map((row) => (
            <div key={row} className={styles.loadingRow}>
              <div className={styles.loadingLine}>
                <Skeleton width="45%" size="sm" />
                <Skeleton width="20%" size="sm" />
              </div>
              <Skeleton width="60%" size="sm" />
            </div>
          ))}
        </div>
      ) : error ? (
        <LoadError message={error} onRetry={onRetry} />
      ) : !hasItems && !summary ? (
        <Empty title={emptyTitle} description={emptyDescription} icon="TrendingUp" />
      ) : (
        <>
          {summary ? <p className={styles.summary}>{summary}</p> : null}
          {!hasItems ? null : groupBy === "sentiment" ? (
            groupBySentiment(items).map((group) => {
              const labelId = `${groupId}-${group.sentiment}`;
              return (
                <div key={group.sentiment} className={styles.group}>
                  <h4 id={labelId} className={styles.groupLabel}>
                    {group.label}
                    <Badge size="sm">
                      {String(group.items.length)}
                    </Badge>
                  </h4>
                  <ul className={styles.list} aria-labelledby={labelId}>
                    {group.items.map((item) => (
                      <Row key={item.id} item={item} />
                    ))}
                  </ul>
                </div>
              );
            })
          ) : (
            <ul className={styles.list} aria-labelledby={titleId}>
              {items.map((item) => (
                <Row key={item.id} item={item} />
              ))}
            </ul>
          )}
          {showActions ? (
            <CardFooter
              className={styles.actions}
              start={
                onAsk ? (
                  <Button appearance="outline" mode="neutral" size="sm" iconStart="MessageCircle" onClick={onAsk}>
                    Ask in Chat
                  </Button>
                ) : null
              }
              end={
                onViewAll ? (
                  <Button appearance="outline" mode="neutral" size="sm" onClick={onViewAll}>
                    {viewAllLabel}
                  </Button>
                ) : null
              }
            />
          ) : null}
        </>
      )}
    </section>
  );
}

function spokenLine(item: ChangeItem) {
  const sentiment = item.sentiment ?? "neutral";
  const why = item.why ? ` ${item.why}.` : "";
  if (item.before === undefined) return `${item.label} ${item.after}.${why}`;
  return `${item.label} ${DIRECTION_WORD[item.direction]} ${item.delta}, ${sentiment}. ${item.before} to ${item.after}.${why}`;
}

/** layout="strip": one metric as a figure. The words stay in the spoken line; on screen the Delta's tone carries sentiment. */
function StripItem({ item }: { item: ChangeItem }) {
  const sentiment = item.sentiment ?? "neutral";
  return (
    <li className={styles.stripItem}>
      <span className={styles.srOnly}>{spokenLine(item)}</span>
      <span className={styles.stripLabel} aria-hidden="true">
        {item.label}
      </span>
      <span className={styles.stripValues} aria-hidden="true">
        {item.before === undefined ? (
          <span className={styles.stripFigure}>{item.after}</span>
        ) : (
          <>
            <span className={styles.stripFigure}>
              {item.before}
              <ArrowRight size={14} strokeWidth={ICON_STROKE} className={styles.stripArrow} />
              {item.after}
            </span>
            <Delta value={item.delta} direction={item.direction} tone={SENTIMENT_TONE[sentiment]} size="sm" className={styles.delta} />
          </>
        )}
      </span>
    </li>
  );
}

/**
 * layout="compact": one metric as a figure in the framed card. The after value leads; the Delta, then
 * "· worse" when the move is bad, then where it came from. The spoken line carries every word.
 */
function CompactItem({ item }: { item: ChangeItem }) {
  const sentiment = item.sentiment ?? "neutral";
  return (
    <li className={styles.compactItem}>
      <span className={styles.srOnly}>{spokenLine(item)}</span>
      <span className={styles.stripLabel} aria-hidden="true">
        {item.label}
      </span>
      <span className={styles.compactValues} aria-hidden="true">
        <span className={styles.compactFigure}>{item.after}</span>
        {item.before === undefined ? null : (
          <>
            <span className={styles.compactChange}>
              <Delta value={item.delta} direction={item.direction} tone={SENTIMENT_TONE[sentiment]} size="sm" className={styles.delta} />
              {sentiment === "bad" ? <span className={styles.compactWorse}>· worse</span> : null}
            </span>
            <span className={styles.compactFrom}>from {item.before}</span>
          </>
        )}
      </span>
    </li>
  );
}

function Row({ item }: { item: ChangeItem }) {
  const sentiment = item.sentiment ?? "neutral";
  const spoken = spokenLine(item);
  return (
    <li className={styles.row}>
      <span className={styles.srOnly}>{spoken}</span>
      <span className={styles.main} aria-hidden="true">
        <span className={styles.labelLine}>
          <span className={styles.label}>{item.label}</span>
          {item.before === undefined ? null : (
            <Delta value={item.delta} direction={item.direction} tone={SENTIMENT_TONE[sentiment]} size="md" className={styles.delta} />
          )}
        </span>
        <span className={styles.values}>
          {item.before === undefined ? null : (
            <>
              <span className={styles.before}>{item.before}</span>
              <ArrowRight size={12} strokeWidth={ICON_STROKE} className={cx(styles.valuesArrow, styles.metaIcon)} />
            </>
          )}
          <span className={styles.after}>{item.after}</span>
          <span className={styles.sentiment}>· {sentiment}</span>
        </span>
        {item.why ? <span className={styles.why}>{item.why}</span> : null}
      </span>
    </li>
  );
}
