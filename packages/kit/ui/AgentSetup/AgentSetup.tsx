"use client";

import { Fragment, useId, useState } from "react";
import { Ban, ChevronRight, CircleAlert, Pause, Send } from "lucide-react";
import { ICON_STROKE } from "../../lib/icon";
import { Alert } from "../Alert";
import { AutonomyDial } from "../AutonomyDial";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { Card } from "../Card";
import { Collapsible } from "../Collapsible";
import { CurrencyInput } from "../CurrencyInput";
import { Divider } from "../Divider";
import { Empty } from "../Empty";
import { LoadError } from "../LoadError";
import { NumberInput } from "../NumberInput";
import { Select } from "../Select";
import { SetupGuide } from "../SetupGuide";
import { Skeleton } from "../Skeleton";
import { Tabs } from "../Tabs";
import { TagInput } from "../TagInput";
import { TimePicker } from "../TimePicker";
import { cx } from "../shared/cx";
import { nisthaAttr } from "../shared/inspect";
import motion from "../shared/motion.module.css";
import { useArrivals } from "../shared/useArrivals";
import { FILTERS, countLine, failedChecks, filterActions, groupByDay, remaining } from "./agentSetup.logic";
import type {
  AgentSetupAction,
  AgentSetupDryRun,
  AgentSetupFieldValue,
  AgentSetupFilter,
  AgentSetupPart,
  AgentSetupProps,
} from "./AgentSetup.types";
import styles from "./AgentSetup.module.css";

export type {
  AgentSetupAction,
  AgentSetupActionKind,
  AgentSetupCheck,
  AgentSetupDryRun,
  AgentSetupField,
  AgentSetupFieldValue,
  AgentSetupFilter,
  AgentSetupPart,
  AgentSetupPreview,
  AgentSetupProps,
} from "./AgentSetup.types";

const KIND_ICON = { send: Send, ask: CircleAlert, pause: Pause, skip: Ban } as const;

/**
 * Block: set up one new agent and turn it on only after a dry run. What it does as one sentence with sm
 * kit fields, the limits, More settings and the AutonomyDial; what it would have done last month, by day,
 * each row opening in place to the email it would send; and a SetupGuide whose Turn on agent is the one
 * solid primary.
 */
export function AgentSetup(props: AgentSetupProps) {
  const {
    title,
    badge,
    description,
    sentenceTitle = "What it does, in your words",
    sentenceHint = "Change any field and the dry run runs again",
    sentence,
    limits,
    onFieldChange,
    moreSettings,
    moreSettingsSummary,
    autonomy: autonomyProp,
    defaultAutonomy = "risk",
    onAutonomyChange,
    autonomyOptions,
    dryRun,
    dryRunTitle = "If it had run last month",
    dryRunning = false,
    dryRunError,
    onRunDryRun,
    onShowMore,
    onEditWording,
    setupTitle = "Before it goes live",
    setupDescription,
    tasks,
    onTaskAction,
    onTurnOn,
    turnOnLabel = "Turn on agent",
    turnOnNote,
    loading = false,
    className,
    ref,
    ...rest
  } = props;
  const titleId = useId();
  const [innerAutonomy, setInnerAutonomy] = useState(defaultAutonomy);
  const autonomy = autonomyProp ?? innerAutonomy;

  return (
    <section
      {...rest}
      {...nisthaAttr("agentsetup", rest)}
      ref={ref}
      className={cx(styles.root, className)}
      aria-labelledby={titleId}
      aria-busy={loading || undefined}
    >
      <header className={styles.head}>
        <div className={styles.titleRow}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          {badge ? (
            <Badge tone="neutral" size="sm">
              {badge}
            </Badge>
          ) : null}
        </div>
        {description ? <p className={styles.lead}>{description}</p> : null}
      </header>

      <div className={cx("layout-split--primary", styles.columns)}>
        <div className={styles.main}>
          <Card headingLevel={3} title={sentenceTitle} description={sentenceHint}>
            {loading ? (
              <div className={styles.loading}>
                <Skeleton width="90%" />
                <Skeleton width="75%" />
                <Skeleton width="60%" />
              </div>
            ) : (
              <div className={styles.sentenceBody}>
                <Sentence parts={sentence} onFieldChange={onFieldChange} />
                {limits?.length ? <Sentence parts={limits} onFieldChange={onFieldChange} /> : null}
                {moreSettings ? (
                  <Collapsible trigger="More settings" meta={moreSettingsSummary}>
                    {moreSettings}
                  </Collapsible>
                ) : null}
                <Divider />
                <AutonomyDial
                  surface="flush"
                  size="sm"
                  value={autonomy}
                  options={autonomyOptions}
                  onValueChange={(id) => {
                    if (autonomyProp === undefined) setInnerAutonomy(id);
                    onAutonomyChange?.(id);
                  }}
                />
              </div>
            )}
          </Card>

          <DryRunCard
            title={dryRunTitle}
            dryRun={loading ? undefined : dryRun}
            loading={loading}
            running={dryRunning}
            error={dryRunError}
            onRun={onRunDryRun}
            onShowMore={onShowMore}
            onEditWording={onEditWording}
          />
        </div>

        <SetupGuide
          className={styles.guide}
          title={setupTitle}
          description={setupDescription}
          tasks={tasks}
          loading={loading}
          onTaskAction={onTaskAction}
          onComplete={onTurnOn}
          completeLabel={turnOnLabel}
          completeNote={turnOnNote}
          keepListOnComplete
        />
      </div>
    </section>
  );
}

/** One sentence: words as text, fields as sm kit controls named by their ariaLabel. */
function Sentence({ parts, onFieldChange }: { parts: AgentSetupPart[]; onFieldChange?: (id: string, value: AgentSetupFieldValue) => void }) {
  const change = (id: string) => (value: AgentSetupFieldValue) => onFieldChange?.(id, value);
  return (
    <div className={styles.sentence}>
      {parts.map((part, index) => {
        if (typeof part === "string") return <Fragment key={index}>{part}</Fragment>;
        switch (part.kind) {
          case "select":
            return (
              <span key={part.id} className={styles.field}>
                <Select
                  id={part.id}
                  size="sm"
                  ariaLabel={part.ariaLabel}
                  options={part.options}
                  value={part.value}
                  onChange={(value) => change(part.id)(value)}
                />
              </span>
            );
          case "time":
            return (
              <span key={part.id} className={styles.field}>
                <TimePicker id={part.id} size="sm" hourCycle="24" ariaLabel={part.ariaLabel} value={part.value} onValueChange={change(part.id)} />
                {part.zone ? <span className={styles.zone}>{part.zone}</span> : null}
              </span>
            );
          case "tags":
            return (
              <span key={part.id} className={cx(styles.field, styles.tags)}>
                <TagInput id={part.id} size="sm" ariaLabel={part.ariaLabel} value={part.value} onChange={change(part.id)} />
              </span>
            );
          case "currency":
            return (
              <span key={part.id} className={cx(styles.field, styles.amount)}>
                <CurrencyInput
                  id={part.id}
                  size="sm"
                  steppers={false}
                  ariaLabel={part.ariaLabel}
                  currency={part.currency}
                  min={part.min}
                  max={part.max}
                  value={part.value}
                  onChange={change(part.id)}
                />
              </span>
            );
          case "number":
            return (
              <span key={part.id} className={cx(styles.field, styles.count)}>
                <NumberInput
                  id={part.id}
                  size="sm"
                  steppers={false}
                  ariaLabel={part.ariaLabel}
                  min={part.min}
                  max={part.max}
                  value={part.value}
                  onChange={change(part.id)}
                />
              </span>
            );
          default:
            return null;
        }
      })}
    </div>
  );
}

interface DryRunCardProps {
  title: string;
  dryRun?: AgentSetupDryRun;
  loading: boolean;
  running: boolean;
  error?: string;
  onRun?: () => void;
  onShowMore?: (filter: AgentSetupFilter) => void;
  onEditWording?: (actionId: string) => void;
}

function DryRunCard({ title, dryRun, loading, running, error, onRun, onShowMore, onEditWording }: DryRunCardProps) {
  const [filter, setFilter] = useState<AgentSetupFilter>("all");
  const actions = dryRun?.actions ?? [];
  const [openId, setOpenId] = useState<string | null>(() => actions.find((action) => action.preview)?.id ?? null);
  // Rows that arrive after the first render (Run again) rise in; a first load stays still.
  const arrived = useArrivals(actions.map((action) => action.id));
  const failed = dryRun ? failedChecks(dryRun) : [];
  const toggle = (id: string) => setOpenId((current) => (current === id ? null : id));

  const ledger = (variant: "wide" | "narrow", kind: AgentSetupFilter) =>
    dryRun ? (
      <Ledger
        variant={variant}
        actions={filterActions(dryRun.actions, kind)}
        more={remaining(dryRun, kind)}
        openId={openId}
        arrived={arrived}
        onToggle={toggle}
        onShowMore={onShowMore ? () => onShowMore(kind) : undefined}
        onEditWording={onEditWording}
      />
    ) : null;

  return (
    <Card
      headingLevel={3}
      title={title}
      description={dryRun?.period}
      flush
      aria-busy={running || undefined}
      headerAction={
        onRun && dryRun && !error
          ? { label: running ? "Running…" : "Run again", iconStart: "RotateCcw", appearance: "ghost", mode: "neutral", onClick: running ? undefined : onRun }
          : undefined
      }
    >
      {loading ? (
        <div className={cx(styles.pad, styles.loading)}>
          <Skeleton width="40%" size="sm" />
          <Skeleton width="100%" />
          <Skeleton width="100%" />
        </div>
      ) : error ? (
        <div className={styles.pad}>
          <LoadError message={error} onRetry={onRun} />
        </div>
      ) : !dryRun ? (
        <div className={styles.pad}>
          <Empty
            size="sm"
            title="No dry run yet"
            description="Run it on last month's records to see what it would have done. Nothing is sent."
            actions={
              onRun ? (
                <Button size="sm" appearance="outline" mode="neutral" iconStart="Play" onClick={onRun}>
                  Run dry run
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className={styles.dryRun}>
          {failed.length ? (
            <div className={styles.pad}>
              <Alert variant="warning" title={failed.length === 1 ? "One check failed" : `${failed.length} checks failed`}>
                {failed.map((check) => (check.detail ? `${check.label}: ${check.detail}` : check.label)).join(" · ")}
              </Alert>
            </div>
          ) : null}
          <div className={styles.wide}>
            <Tabs
              className={styles.tabs}
              ariaLabel="Dry run actions"
              size="md"
              value={filter}
              onChange={(id) => setFilter(id as AgentSetupFilter)}
              items={FILTERS.map((item) => ({ id: item.id, label: item.label, count: dryRun.counts[item.id], content: ledger("wide", item.id) }))}
            />
          </div>
          <div className={styles.narrow}>
            <div className={styles.pad}>
              <Select
                id={`${title}-filter`.replace(/\W+/g, "-")}
                size="md"
                ariaLabel="Dry run actions"
                value={filter}
                onChange={(value) => setFilter(value as AgentSetupFilter)}
                options={FILTERS.map((item) => ({ value: item.id, label: `${item.label} ${dryRun.counts[item.id]}` }))}
              />
              <p className={styles.countLine}>{countLine(dryRun)}</p>
            </div>
            {ledger("narrow", filter)}
          </div>
        </div>
      )}
    </Card>
  );
}

interface LedgerProps {
  variant: "wide" | "narrow";
  actions: AgentSetupAction[];
  more: number;
  openId: string | null;
  arrived: ReadonlyMap<string, number>;
  onToggle: (id: string) => void;
  onShowMore?: () => void;
  onEditWording?: (actionId: string) => void;
}

function Ledger({ variant, actions, more, openId, arrived, onToggle, onShowMore, onEditWording }: LedgerProps) {
  const uid = useId();
  if (!actions.length) return <p className={cx(styles.pad, styles.none)}>Nothing here in this dry run.</p>;
  return (
    <div className={styles.ledger}>
      {groupByDay(actions).map((group) => (
        <section key={group.day} className={styles.day} aria-label={group.day}>
          <h4 className={styles.dayLabel}>{group.day}</h4>
          <ul className={styles.rows}>
            {group.actions.map((action) => {
              const Icon = KIND_ICON[action.kind];
              const open = openId === action.id;
              const panelId = `${uid}-${variant}-${action.id}`;
              const text = (
                <>
                  <Icon size={16} strokeWidth={ICON_STROKE} aria-hidden="true" className={cx(styles.kindIcon, styles[action.kind])} />
                  <span className={styles.rowText}>
                    {action.summary}
                    {action.party ? <> <strong className={styles.party}>{action.party}</strong></> : null}
                    {action.detail ? <span className={styles.detail}> · {action.detail}</span> : null}
                  </span>
                  {action.reference ? <span className={styles.reference}>{action.reference}</span> : null}
                  {action.amount ? <span className={styles.amountCell}>{action.amount}</span> : null}
                </>
              );
              return (
                <li key={action.id} className={cx(styles.row, arrived.has(action.id) && motion.riseIn)}>
                  {action.preview ? (
                    <>
                      <button type="button" className={styles.rowButton} aria-expanded={open} aria-controls={panelId} onClick={() => onToggle(action.id)}>
                        {text}
                        <ChevronRight
                          size={16}
                          strokeWidth={ICON_STROKE}
                          aria-hidden="true"
                          className={cx(styles.chevron, motion.turn, open && motion.turnOpen)}
                        />
                      </button>
                      <div id={panelId} role="region" aria-label={`${action.summary} ${action.party ?? ""}`.trim()} className={cx(motion.glide, open && motion.glideOpen)} inert={!open}>
                        <div className={motion.glideInner}>
                          <div className={cx(styles.previewWrap, motion.glideFade)}>
                            <div className={styles.preview}>
                              <div className={styles.previewHead}>
                                <p className={styles.previewMeta}>
                                  To <span className={styles.previewStrong}>{action.preview.to}</span>
                                  {action.preview.from ? <> · from {action.preview.from}</> : null}
                                </p>
                                <p className={styles.subject}>{action.preview.subject}</p>
                              </div>
                              <div className={styles.previewBody}>
                                {(Array.isArray(action.preview.body) ? action.preview.body : [action.preview.body]).map((line, index) => (
                                  <p key={index}>{line}</p>
                                ))}
                              </div>
                            </div>
                            {action.preview.note || onEditWording ? (
                              <div className={styles.previewFoot}>
                                {action.preview.note ? <p className={styles.previewNote}>{action.preview.note}</p> : <span />}
                                {onEditWording ? (
                                  <Button size="sm" appearance="ghost" mode="neutral" onClick={() => onEditWording(action.id)}>
                                    Edit wording
                                  </Button>
                                ) : null}
                              </div>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className={styles.rowStatic}>
                      {text}
                      <span className={styles.chevron} aria-hidden="true" />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {more > 0 && onShowMore ? (
        <div className={styles.more}>
          <Button size="sm" appearance="ghost" mode="neutral" onClick={onShowMore}>
            {`Show ${more} more`}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
