"use client";

import { Fragment, useId, useState } from "react";
import { CircleAlert } from "lucide-react";
import { ICON_STROKE } from "../../lib/icon";
import { Avatar } from "../Avatar";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { Card } from "../Card";
import { CurrencyInput } from "../CurrencyInput";
import { IconButton } from "../IconButton";
import { Input } from "../Input";
import { ListView } from "../ListView";
import { Meter } from "../Meter";
import { SegmentedControl } from "../SegmentedControl";
import { Select } from "../Select";
import { Skeleton } from "../Skeleton";
import { cx } from "../shared/cx";
import { nisthaAttr } from "../shared/inspect";
import { useKitLabels } from "../shared/labels";
import motion from "../shared/motion.module.css";
import { useArrivals, useStatusChanges } from "../shared/useArrivals";
import {
  SCOPES,
  changedCount,
  fieldsOf,
  filterSystems,
  initialsOf,
  scopeLabel,
  totalChanged,
  unsavedLine,
} from "./agentAccess.logic";
import type {
  AgentAccessActivity,
  AgentAccessFieldValue,
  AgentAccessPart,
  AgentAccessProps,
  AgentAccessScope,
  AgentAccessSystem,
  AgentAccessText,
} from "./AgentAccess.types";
import styles from "./AgentAccess.module.css";

export type {
  AgentAccessActivity,
  AgentAccessField,
  AgentAccessFieldValue,
  AgentAccessHistoryItem,
  AgentAccessPart,
  AgentAccessProps,
  AgentAccessScope,
  AgentAccessSystem,
  AgentAccessText,
} from "./AgentAccess.types";

/**
 * Block: what one agent may reach and do, as a plain ledger. A head with the agent, one plain
 * sentence of what it may do and the two head actions; Systems and data, one row per system that
 * opens in place to its rules as a sentence of sm kit fields; This week and Access history on the
 * right; and a bordered save card at the foot while there are unsaved changes.
 */
export function AgentAccess(props: AgentAccessProps) {
  const {
    name,
    initials,
    badge,
    headline,
    meta,
    onRevokeAll,
    revokeAllLabel = "Revoke all access",
    onAddConnection,
    addConnectionLabel = "Add connection",
    systemsTitle = "Systems and data",
    systems,
    searchLabel = "Find a system",
    defaultOpenId,
    onScopeChange,
    onFieldChange,
    onRevoke,
    activityTitle = "This week",
    activityMeta,
    activity,
    historyTitle = "Access history",
    history,
    unsavedCount,
    unsavedDetail,
    savedAt,
    onSave,
    onDiscard,
    saving = false,
    saveLabel = "Save changes",
    discardLabel = "Discard",
    loading = false,
    className,
    ref,
    ...rest
  } = props;
  const titleId = useId();
  const unsaved = unsavedCount ?? totalChanged(systems);

  return (
    <section
      {...rest}
      {...nisthaAttr("agentaccess", rest)}
      ref={ref}
      className={cx(styles.root, className)}
      aria-labelledby={titleId}
      aria-busy={loading || undefined}
    >
      <header className={styles.head}>
        <div className={styles.headText}>
          <div className={styles.agent}>
            <Avatar name={name} initials={initials} size="sm" tone="neutral" />
            <span className={styles.agentName}>{name}</span>
            {badge ? (
              <Badge tone="success" size="sm">
                {badge}
              </Badge>
            ) : null}
          </div>
          <h2 id={titleId} className={styles.headline}>
            <Text text={headline} />
          </h2>
          {meta ? <p className={styles.meta}>{meta}</p> : null}
        </div>
        {onRevokeAll || onAddConnection ? (
          <div className={styles.headActions}>
            {onRevokeAll ? (
              <Button appearance="ghost" mode="danger" onClick={onRevokeAll}>
                {revokeAllLabel}
              </Button>
            ) : null}
            {onAddConnection ? (
              <Button
                appearance="outline"
                mode="neutral"
                iconStart="Plus"
                onClick={onAddConnection}
              >
                {addConnectionLabel}
              </Button>
            ) : null}
          </div>
        ) : null}
      </header>

      <div className={cx("layout-split--primary", styles.columns)}>
        <SystemsCard
          title={systemsTitle}
          systems={systems}
          searchLabel={searchLabel}
          defaultOpenId={defaultOpenId}
          loading={loading}
          onScopeChange={onScopeChange}
          onFieldChange={onFieldChange}
          onRevoke={onRevoke}
        />

        <div className={styles.rail}>
          {activity ? (
            <ActivityCard
              title={activityTitle}
              meta={activityMeta}
              activity={activity}
              loading={loading}
            />
          ) : null}
          {history ? (
            <Card headingLevel={3} size="sm" title={historyTitle}>
              {loading ? (
                <Skeleton width="100%" />
              ) : (
                <ListView
                  className={styles.history}
                  label={historyTitle}
                  size="sm"
                  flush
                  items={history.map((item) => ({
                    id: item.id,
                    primary: item.text,
                    secondary: item.detail
                      ? `${item.who} · ${item.detail}`
                      : item.who,
                    name: item.who,
                    avatarTone: "neutral" as const,
                    value: item.date,
                  }))}
                />
              )}
            </Card>
          ) : null}
        </div>
      </div>

      {unsaved > 0 && onSave ? (
        <SaveCard
          count={unsaved}
          detail={unsavedDetail}
          savedAt={savedAt}
          onSave={onSave}
          onDiscard={onDiscard}
          saving={saving}
          saveLabel={saveLabel}
          discardLabel={discardLabel}
        />
      ) : null}
    </section>
  );
}

/** Words, with mono runs for amounts and counts. */
function Text({ text }: { text: AgentAccessText }) {
  if (typeof text === "string") return <>{text}</>;
  return (
    <>
      {text.map((part, index) =>
        typeof part === "string" ? (
          <Fragment key={index}>{part}</Fragment>
        ) : (
          <span key={index} className={styles.mono}>
            {part.mono}
          </span>
        ),
      )}
    </>
  );
}

interface SystemsCardProps {
  title: string;
  systems: AgentAccessSystem[];
  searchLabel: string;
  defaultOpenId?: string;
  loading: boolean;
  onScopeChange?: (systemId: string, scope: AgentAccessScope) => void;
  onFieldChange?: (
    systemId: string,
    fieldId: string,
    value: AgentAccessFieldValue,
  ) => void;
  onRevoke?: (systemId: string) => void;
}

function SystemsCard({
  title,
  systems,
  searchLabel,
  defaultOpenId,
  loading,
  onScopeChange,
  onFieldChange,
  onRevoke,
}: SystemsCardProps) {
  const uid = useId();
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(
    () =>
      defaultOpenId ??
      systems.find((system) => system.rules?.length)?.id ??
      null,
  );
  const shown = filterSystems(systems, query);
  const connected = systems.filter(
    (system) => system.status !== "error",
  ).length;

  return (
    <Card flush className={styles.systems} aria-labelledby={`${uid}-title`}>
      <div className={styles.table}>
        <div className={styles.systemsHead}>
          <h3 id={`${uid}-title`} className={styles.systemsTitle}>
            {title}
          </h3>
          <span className={styles.connected}>{`${connected} connected`}</span>
          <div className={styles.search}>
            <Input
              id={`${uid}-search`}
              type="search"
              size="sm"
              iconStart="Search"
              placeholder={searchLabel}
              ariaLabel={searchLabel}
              value={query}
              onChange={setQuery}
            />
          </div>
        </div>
        <div className={styles.columnsHead} aria-hidden="true">
          <span>System</span>
          <span>Scope</span>
          <span>In plain words</span>
          <span />
        </div>
        {loading ? (
          <div className={styles.loading}>
            <Skeleton width="100%" />
            <Skeleton width="100%" />
            <Skeleton width="80%" />
          </div>
        ) : shown.length ? (
          <ul className={styles.ledger}>
            {shown.map((system) => (
              <SystemRow
                key={system.id}
                uid={uid}
                system={system}
                open={openId === system.id}
                onToggle={() =>
                  setOpenId((current) =>
                    current === system.id ? null : system.id,
                  )
                }
                onScopeChange={onScopeChange}
                onFieldChange={onFieldChange}
                onRevoke={onRevoke}
              />
            ))}
          </ul>
        ) : (
          <p
            className={styles.none}
          >{`No system matches “${query.trim()}”.`}</p>
        )}
      </div>
    </Card>
  );
}

interface SystemRowProps {
  uid: string;
  system: AgentAccessSystem;
  open: boolean;
  onToggle: () => void;
  onScopeChange?: (systemId: string, scope: AgentAccessScope) => void;
  onFieldChange?: (
    systemId: string,
    fieldId: string,
    value: AgentAccessFieldValue,
  ) => void;
  onRevoke?: (systemId: string) => void;
}

function SystemRow({
  uid,
  system,
  open,
  onToggle,
  onScopeChange,
  onFieldChange,
  onRevoke,
}: SystemRowProps) {
  const labels = useKitLabels();
  const panelId = `${uid}-${system.id}`;
  const opens = Boolean(system.rules?.length || system.usage || onRevoke);
  const changed = changedCount(system);
  const error = system.status === "error";
  // A field that becomes changed after the first render fades its dot in; the first load stays still.
  const dotsArrived = useStatusChanges(
    fieldsOf(system).map(
      (field) => [field.id, field.changed ? "changed" : "saved"] as const,
    ),
  );

  return (
    <li className={cx(styles.system, open && styles.open)}>
      <div className={styles.row}>
        <div className={styles.who}>
          <span className={styles.tile} aria-hidden="true">
            {initialsOf(system.name, system.initials)}
          </span>
          <div className={styles.whoText}>
            <span className={styles.nameLine}>
              <span className={styles.name}>{system.name}</span>
              <span
                className={cx(styles.dot, error && styles.dotError)}
                aria-hidden="true"
              />
              <span className={styles.srOnly}>
                {error ? ", not connected" : ", connected"}
              </span>
            </span>
            {system.account ? (
              <span className={styles.account}>{system.account}</span>
            ) : null}
          </div>
        </div>
        <div className={styles.scope}>
          {open && onScopeChange ? (
            <SegmentedControl
              size="sm"
              ariaLabel={`${system.name} scope`}
              items={SCOPES}
              value={system.scope}
              onChange={(value) =>
                onScopeChange(system.id, value as AgentAccessScope)
              }
            />
          ) : (
            <span className={styles.scopeWord}>
              <span className={styles.srOnly}>Scope: </span>
              {scopeLabel(system.scope)}
            </span>
          )}
        </div>
        <p className={cx(styles.summary, open && styles.summaryOpen)}>
          {open ? (
            changed ? (
              `Open below · ${unsavedLine(changed)}`
            ) : (
              "Open below"
            )
          ) : (
            <Text text={system.summary} />
          )}
        </p>
        <div className={styles.toggle}>
          {opens ? (
            <IconButton
              icon="ChevronDown"
              size="sm"
              appearance="ghost"
              mode="neutral"
              ariaLabel={`${system.name} rules`}
              aria-expanded={open}
              aria-controls={panelId}
              className={cx(styles.chevron, open && styles.chevronOpen)}
              onClick={onToggle}
            />
          ) : null}
        </div>
      </div>
      {opens ? (
        <div
          id={panelId}
          role="region"
          aria-label={`${system.name} rules`}
          className={cx(motion.glide, open && motion.glideOpen)}
          inert={!open}
        >
          <div className={motion.glideInner}>
            <div className={cx(styles.panel, motion.glideFade)}>
              <p className={styles.srOnly}>
                <Text text={system.summary} />
              </p>
              {system.rules?.map((parts, index) => (
                <Rule
                  key={index}
                  parts={parts}
                  editedLabel={labels.edited}
                  arrived={dotsArrived}
                  onFieldChange={
                    onFieldChange
                      ? (fieldId, value) =>
                          onFieldChange(system.id, fieldId, value)
                      : undefined
                  }
                />
              ))}
              {system.usage || onRevoke ? (
                <div className={styles.usage}>
                  {system.usage ? (
                    <>
                      <span className={styles.meter}>
                        <Meter
                          value={system.usage.value}
                          size="sm"
                          label={
                            system.usage.meterLabel ??
                            `${system.name} limit used today`
                          }
                        />
                      </span>
                      <p className={styles.usageText}>
                        <Text text={system.usage.label} />
                      </p>
                    </>
                  ) : (
                    <span className={styles.usageText} />
                  )}
                  {onRevoke ? (
                    <Button
                      size="sm"
                      appearance="ghost"
                      mode="danger"
                      onClick={() => onRevoke(system.id)}
                    >
                      Revoke
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </li>
  );
}

interface RuleProps {
  parts: AgentAccessPart[];
  editedLabel: string;
  arrived: ReadonlySet<string>;
  onFieldChange?: (fieldId: string, value: AgentAccessFieldValue) => void;
}

/** One rule sentence: words as text, fields as sm kit controls with a changed dot inside them. */
function Rule({ parts, editedLabel, arrived, onFieldChange }: RuleProps) {
  return (
    <div className={styles.rule}>
      {parts.map((part, index) => {
        if (typeof part === "string")
          return <Fragment key={index}>{` ${part} `}</Fragment>;
        const dot = part.changed ? (
          <>
            <span
              className={cx(
                styles.changed,
                arrived.has(part.id) && motion.fadeIn,
              )}
              aria-hidden="true"
            />
            <span className={styles.srOnly}>{editedLabel}</span>
          </>
        ) : null;
        if (part.kind === "currency") {
          return (
            <span
              key={part.id}
              className={cx(
                styles.field,
                styles.amount,
                part.changed && styles.fieldChanged,
              )}
            >
              <CurrencyInput
                id={part.id}
                size="sm"
                steppers={false}
                ariaLabel={part.ariaLabel}
                currency={part.currency}
                min={part.min}
                max={part.max}
                value={part.value}
                onChange={(value) => onFieldChange?.(part.id, value)}
              />
              {dot}
            </span>
          );
        }
        return (
          <span
            key={part.id}
            className={cx(
              styles.field,
              styles.choice,
              part.changed && styles.fieldChanged,
            )}
          >
            <Select
              id={part.id}
              size="sm"
              ariaLabel={part.ariaLabel}
              options={part.options}
              value={part.value}
              onChange={(value) =>
                onFieldChange?.(
                  part.id,
                  Array.isArray(value) ? (value[0] ?? null) : value,
                )
              }
            />
            {dot}
          </span>
        );
      })}
    </div>
  );
}

function ActivityCard({
  title,
  meta,
  activity,
  loading,
}: {
  title: string;
  meta?: string;
  activity: AgentAccessActivity[];
  loading: boolean;
}) {
  // Rows that arrive after the first render rise in; a first load stays still.
  const arrived = useArrivals(activity.map((item) => item.id));
  return (
    <Card headingLevel={3} size="sm" title={title} meta={meta}>
      {loading ? (
        <Skeleton width="100%" />
      ) : (
        <ul className={styles.activity}>
          {activity.map((item) => (
            <li
              key={item.id}
              className={cx(
                styles.event,
                item.state && styles.eventFlagged,
                arrived.has(item.id) && motion.riseIn,
              )}
            >
              {item.state ? (
                <div className={styles.eventTop}>
                  <Badge
                    tone={item.state === "blocked" ? "danger" : "warning"}
                    size="sm"
                  >
                    {item.state === "blocked" ? "Blocked" : "Waiting"}
                  </Badge>
                  <span className={styles.time}>{item.time}</span>
                </div>
              ) : null}
              <div className={styles.eventMain}>
                <p className={styles.eventText}>
                  <Text text={item.text} />
                </p>
                {item.state ? null : (
                  <span className={styles.time}>{item.time}</span>
                )}
              </div>
              {item.detail ? (
                <p className={styles.eventDetail}>{item.detail}</p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

interface SaveCardProps {
  count: number;
  detail?: string;
  savedAt?: string;
  onSave: () => void;
  onDiscard?: () => void;
  saving: boolean;
  saveLabel: string;
  discardLabel: string;
}

/** The foot save card: what is unsaved in words, then Discard and Save changes (Save over Discard when narrow). */
function SaveCard({
  count,
  detail,
  savedAt,
  onSave,
  onDiscard,
  saving,
  saveLabel,
  discardLabel,
}: SaveCardProps) {
  const line = [detail, savedAt ? `last saved ${savedAt}` : undefined]
    .filter(Boolean)
    .join(" · ");
  return (
    <div role="region" aria-label={saveLabel} className={styles.saveRegion}>
      <Card size="sm" className={styles.saveCard}>
        <div className={styles.save}>
          <div className={styles.saveStatus}>
            <CircleAlert
              size={16}
              strokeWidth={ICON_STROKE}
              aria-hidden="true"
              className={styles.saveIcon}
            />
            <div className={styles.saveText}>
              <p className={styles.saveTitle} role="status" aria-live="polite">
                {unsavedLine(count)}
              </p>
              {line ? <p className={styles.saveDetail}>{line}</p> : null}
            </div>
          </div>
          <div className={styles.saveActions}>
            {onDiscard ? (
              <Button
                className={styles.discard}
                appearance="outline"
                mode="neutral"
                disabled={saving}
                onClick={onDiscard}
              >
                {discardLabel}
              </Button>
            ) : null}
            <Button
              className={styles.saveButton}
              appearance="solid"
              mode="primary"
              loading={saving}
              onClick={onSave}
            >
              {saveLabel}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
