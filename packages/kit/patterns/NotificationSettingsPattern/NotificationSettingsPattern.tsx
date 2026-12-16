"use client";

import { useId, useState, useSyncExternalStore, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { User } from "lucide-react";
import { Alert } from "../../ui/Alert";
import { Checkbox } from "../../ui/Checkbox";
import { Divider } from "../../ui/Divider";
import { Field } from "../../ui/Field";
import { PageHeader } from "../../ui/PageHeader";
import { SaveBar } from "../../ui/SaveBar";
import { Section } from "../../ui/Section";
import { Select } from "../../ui/Select";
import { Skeleton } from "../../ui/Skeleton";
import { Switch } from "../../ui/Switch";
import { Table } from "../../ui/Table";
import { TimePicker } from "../../ui/TimePicker";
import { SettingsPattern, type SettingsSection } from "../SettingsPattern";
import {
  CHANNELS,
  DAYS_OPTIONS,
  DIGEST,
  DIGEST_HINTS,
  DIGEST_OPTIONS,
  GROUPS,
  KINDS,
  PAGE_COPY,
  PREFS_DRAFT,
  PREFS_SAVED,
  QUIET,
  QUIET_DRAFT,
  QUIET_SAVED,
  SLACK_PAUSED,
  type Channel,
  type ChannelPrefs,
  type KindGroup,
  type QuietHours,
} from "./notification-settings-data";
import "./NotificationSettingsPattern.css";

export type NotificationSettingsState = "ready" | "loading";
export type SlackState = "paused" | "connected";

export interface NotificationSettingsPatternProps {
  /** ready, or loading (Skeletons in place of the tables and the form groups). Default ready. */
  state?: NotificationSettingsState;
  /** paused: a warning Alert with Reconnect and every Slack Switch disabled (choices kept). Default paused. */
  slack?: SlackState;
  /**
   * Settings section (controlled). Notifications shows this page; the other sections are the settings
   * pattern's own. Default notifications.
   */
  section?: SettingsSection | null;
  onSectionChange?: (section: SettingsSection | null) => void;
  /** Gives each settings nav row a URL. */
  sectionHref?: (section: SettingsSection) => string;
  /** Where Back to app goes. Default "/". */
  appHref?: string;
  /** Page-level actions, e.g. Ask (outline neutral, sm wide and lg narrow). */
  headerActions?: ReactNode;
  /** Reconnect in the Slack paused Alert. */
  onReconnect?: () => void;
  /** Save changes in the SaveBar: channels, digest and quiet hours together. */
  onSave?: (settings: { prefs: ChannelPrefs; digest: string; quiet: QuietHours }) => void;
  onCancel?: () => void;
}

/* Narrow = below --grid-breakpoint-md, read at runtime (64rem fallback), as in the settings pattern. */
function narrowQuery(): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue("--grid-breakpoint-md").trim();
  return `(width < ${value || "64rem"})`;
}

function subscribe(onChange: () => void) {
  const query = window.matchMedia(narrowQuery());
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function useNarrow(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(narrowQuery()).matches,
    () => false,
  );
}

/** ⌘/Ctrl+S submits the form it is pressed in. */
function saveShortcut(event: KeyboardEvent<HTMLFormElement>) {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
    event.preventDefault();
    event.currentTarget.requestSubmit();
  }
}

const sameQuiet = (a: QuietHours, b: QuietHours) =>
  a.on === b.on && a.from === b.from && a.to === b.to && a.days === b.days && a.letNeedsYouThrough === b.letNeedsYouThrough;

/* Channel lanes are compact: they fit their Switch, so all four columns stay in one grid at 390 (no stack). */
const COLUMNS = [
  { key: "kind", header: "Kind" },
  ...CHANNELS.map((channel) => ({
    key: channel.key,
    header: channel.header,
    compact: true,
  })),
];

/**
 * Notifications for one person, inside the settings pattern's shell (Notifications marked current). A Slack
 * paused Alert, then Needs you and Updates as kit Tables with an In app, Email and Slack Switch per kind, the
 * email digest, and quiet hours. One SaveBar saves it all and names what changed.
 */
export function NotificationSettingsPattern({
  state = "ready",
  slack = "paused",
  section,
  onSectionChange,
  sectionHref,
  appHref = "/",
  headerActions,
  onReconnect,
  onSave,
  onCancel,
}: NotificationSettingsPatternProps) {
  const uid = useId();
  const narrow = useNarrow();
  const [ownSection, setOwnSection] = useState<SettingsSection | null>("notifications");
  const current = section !== undefined ? section : ownSection;
  const loading = state === "loading";
  const paused = slack === "paused";
  const size = narrow ? "lg" : "md";
  const id = (part: string) => `${uid}-${part}`;

  // What the server has, and the draft. The demo opens dirty: one channel and quiet hours.
  const [saved, setSaved] = useState({
    prefs: PREFS_SAVED,
    digest: DIGEST_OPTIONS[0].value,
    quiet: QUIET_SAVED,
  });
  const [prefs, setPrefs] = useState(PREFS_DRAFT);
  const [digest, setDigest] = useState(saved.digest);
  const [quiet, setQuiet] = useState(QUIET_DRAFT);

  // The SaveBar names what changed: a kind and its channel, then the digest, then quiet hours.
  const changes = [
    ...KINDS.flatMap((kind) =>
      CHANNELS.filter((channel) => prefs[kind.id][channel.key] !== saved.prefs[kind.id][channel.key]).map(
        (channel) => `${kind.label} ${channel.phrase}`,
      ),
    ),
    ...(digest !== saved.digest ? [DIGEST.title] : []),
    ...(sameQuiet(quiet, saved.quiet) ? [] : [QUIET.title]),
  ];

  function goSection(next: SettingsSection | null) {
    setOwnSection(next);
    onSectionChange?.(next);
  }

  function save() {
    if (changes.length === 0) return;
    setSaved({ prefs, digest, quiet });
    onSave?.({ prefs, digest, quiet });
  }

  function cancel() {
    setPrefs(saved.prefs);
    setDigest(saved.digest);
    setQuiet(saved.quiet);
    onCancel?.();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    save();
  }

  function toggle(kindId: string, channel: Channel, on: boolean) {
    setPrefs((value) => ({
      ...value,
      [kindId]: { ...value[kindId], [channel]: on },
    }));
  }

  /* ---------- Channels ---------- */

  function kindTable(group: KindGroup) {
    const kinds = KINDS.filter((kind) => kind.group === group);
    const { title, description } = GROUPS[group];
    return (
      <Section title={title} count={kinds.length} description={description} size="sm">
        {loading ? (
          <Skeleton layout="table" lines={kinds.length} label={`Loading ${title}`} />
        ) : (
          <Table
            aria-label={title}
            // Wide, lg: 12px row padding so each kind's two lines breathe. Narrow, sm: 4px cell sides, so the Kind
            // column at its 12rem minimum and three compact Switch lanes share a 390 screen without scrolling.
            size={narrow ? "sm" : "lg"}
            columns={COLUMNS}
            rows={kinds.map((kind) => {
              const Icon = kind.icon;
              return {
                kind: (
                  <span className="notification-settings-pattern__kind">
                    <span className={`notification-settings-pattern__icon notification-settings-pattern__icon--${kind.tone}`}>
                      <Icon aria-hidden="true" />
                    </span>
                    <span className="notification-settings-pattern__two-line">
                      <span className="notification-settings-pattern__strong">{kind.label}</span>
                      <span className="notification-settings-pattern__caption">{kind.example}</span>
                    </span>
                  </span>
                ),
                ...Object.fromEntries(
                  CHANNELS.map((channel) => [
                    channel.key,
                    <Switch
                      key={channel.key}
                      id={id(`${kind.id}-${channel.key}`)}
                      ariaLabel={`${kind.label} ${channel.phrase}`}
                      checked={prefs[kind.id][channel.key]}
                      // Slack paused: the choice is kept and shown, but can't change until it's back.
                      disabled={channel.key === "slack" && paused}
                      onChange={(on) => toggle(kind.id, channel.key, on)}
                    />,
                  ]),
                ),
              };
            })}
          />
        )}
      </Section>
    );
  }

  /* ---------- Digest and quiet hours ---------- */

  const digestSection = (
    <Section title={DIGEST.title} description={DIGEST.description} size="sm">
      {loading ? (
        <Skeleton lines={2} label="Loading email digest" />
      ) : (
        <div className="layout-split--thirds">
          <Field label={DIGEST.label} htmlFor={id("digest")} hint={DIGEST_HINTS[digest]}>
            <Select
              id={id("digest")}
              size={size}
              name="digest"
              options={DIGEST_OPTIONS}
              value={digest}
              onChange={(next) => setDigest(String(next))}
            />
          </Field>
        </div>
      )}
    </Section>
  );

  const quietOff = !quiet.on;
  const wasOff = quiet.on && !saved.quiet.on;
  const throughId = id("through-description");

  const quietSection = (
    <Section title={QUIET.title} description={QUIET.description} size="sm">
      {loading ? (
        <Skeleton lines={3} label="Loading quiet hours" />
      ) : (
        <div className="notification-settings-pattern__quiet">
          {/* Under the heading, not beside it: Section actions are kit Buttons only. */}
          <div className="notification-settings-pattern__quiet-switch">
            <Switch
              id={id("quiet")}
              label={QUIET.switchLabel}
              checked={quiet.on}
              onChange={(on) => setQuiet((value) => ({ ...value, on }))}
            />
          </div>
          <div className="notification-settings-pattern__times">
            <Field label="From" htmlFor={id("from")} hint={wasOff ? QUIET.wasOff : undefined}>
              <TimePicker
                id={id("from")}
                ariaLabel="From"
                hourCycle="24"
                name="quiet-from"
                disabled={quietOff}
                value={quiet.from}
                onValueChange={(from) => setQuiet((value) => ({ ...value, from }))}
              />
            </Field>
            <Field label="To" htmlFor={id("to")}>
              <TimePicker
                id={id("to")}
                ariaLabel="To"
                hourCycle="24"
                name="quiet-to"
                disabled={quietOff}
                value={quiet.to}
                onValueChange={(to) => setQuiet((value) => ({ ...value, to }))}
              />
            </Field>
            <Field label="Days" htmlFor={id("days")} hint={QUIET.timeZone}>
              <Select
                id={id("days")}
                size={size}
                name="quiet-days"
                options={DAYS_OPTIONS}
                disabled={quietOff}
                value={quiet.days}
                onChange={(days) => setQuiet((value) => ({ ...value, days: String(days) }))}
              />
            </Field>
          </div>
          <div className="notification-settings-pattern__through">
            <Checkbox
              id={id("through")}
              label={QUIET.throughLabel}
              describedBy={throughId}
              disabled={quietOff}
              checked={quiet.letNeedsYouThrough}
              onChange={(letNeedsYouThrough) => setQuiet((value) => ({ ...value, letNeedsYouThrough }))}
            />
            <p id={throughId} className="notification-settings-pattern__caption">
              {QUIET.throughDescription(quiet.to)}
            </p>
          </div>
        </div>
      )}
    </Section>
  );

  /* ---------- Page ---------- */

  const page = (
    <main
      className={`layout-canvas layout-canvas--sticky-header settings-pattern notification-settings-pattern${narrow ? " layout-shell--viewport settings-pattern--narrow" : ""}`}
      aria-label={`Settings: ${PAGE_COPY.title}`}
    >
      <div className="layout-header">
        <PageHeader
          title={PAGE_COPY.title}
          subtitle={
            <>
              <User aria-hidden="true" />
              {PAGE_COPY.scope}
            </>
          }
          breadcrumbs={narrow ? [{ label: "Settings", onClick: () => goSection(null) }, { label: PAGE_COPY.title }] : undefined}
          actions={headerActions}
        />
      </div>

      <form className="layout-content notification-settings-pattern__sheet" onSubmit={submit} onKeyDown={saveShortcut} noValidate>
        {paused && !loading ? (
          <Alert
            variant="warning"
            title={SLACK_PAUSED.title}
            action={{
              label: SLACK_PAUSED.action,
              appearance: "outline",
              onClick: () => onReconnect?.(),
            }}
          >
            {SLACK_PAUSED.body}
          </Alert>
        ) : null}
        {kindTable("needs-you")}
        {kindTable("updates")}
        <Divider />
        {digestSection}
        <Divider />
        {quietSection}
      </form>

      {/* Nothing to save until the settings load. */}
      {loading ? null : (
        <SaveBar state={changes.length > 0 ? "dirty" : "saved"} changes={changes} discardLabel="Cancel" onDiscard={cancel} onSave={save} />
      )}
    </main>
  );

  return (
    <SettingsPattern
      section={current}
      onSectionChange={goSection}
      sectionHref={sectionHref}
      appHref={appHref}
      headerActions={headerActions}
    >
      {current === "notifications" ? page : undefined}
    </SettingsPattern>
  );
}
