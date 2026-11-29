"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { Alert } from "../../ui/Alert";
import { AlertDialog } from "../../ui/AlertDialog";
import { AppHeader } from "../../ui/AppHeader";
import { Avatar } from "../../ui/Avatar";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Checkbox } from "../../ui/Checkbox";
import { Drawer } from "../../ui/Drawer";
import { Field } from "../../ui/Field";
import { FieldSet } from "../../ui/FieldSet";
import { IconButton } from "../../ui/IconButton";
import { IntegrationPicker, type IntegrationItem } from "../../ui/IntegrationPicker";
import { Modal } from "../../ui/Modal";
import { PageHeader } from "../../ui/PageHeader";
import { RadioGroup } from "../../ui/RadioGroup";
import { Section } from "../../ui/Section";
import { Select } from "../../ui/Select";
import { SideNav } from "../../ui/SideNav";
import { Table, type TableColumn } from "../../ui/Table";
import { Tabs } from "../../ui/Tabs";
import { Input } from "../../ui/Input";
import { Textarea } from "../../ui/Textarea";
import {
  ACTIVITY,
  ATTENTION_ALERT,
  ATTENTION_ID,
  CATEGORIES,
  CONFIGURE,
  CONNECT,
  CONNECT_ACCOUNTS,
  DEFAULT_ENTITIES,
  DISCONNECT,
  ENTITIES,
  FREQUENCIES,
  INTEGRATIONS,
  NAV,
  PAGE,
  PERMISSIONS,
  RECORDS,
  REQUEST,
  RECORD_TARGETS,
  RULES,
  STATUSES,
  STATUS_TARGETS,
  accessOptions,
  existingKind,
  findExisting,
  tileMenu,
  withAttention,
  type IntegrationsTab,
} from "./integrations-data";
import "./IntegrationsPattern.css";

export interface IntegrationsPatternProps {
  /** The catalogue. Defaults to the Northwind demo providers. */
  items?: IntegrationItem[];
  /** Salesforce's last sync failed: its tile needs attention and a page Alert says why (a demo view). */
  attention?: boolean;
  /** The catalogue is still loading: the header stays, the tiles are Skeletons. */
  loading?: boolean;
  /** Search text on first render, e.g. a typo for the empty search view. */
  defaultQuery?: string;
  /** Open the Connect dialog for this id on first render (a demo view). */
  defaultConnectId?: string;
  /** Open the Configure panel for this id on first render (a demo view). */
  defaultConfigureId?: string;
  /** Continue in the Connect dialog: hand off to the provider. Default: the tile reads Connecting…, then Connected. */
  onConnect?: (id: string, settings: { account: string; access: "all" | "selected"; entities: string[]; permissions: string[] }) => void;
  onDisconnect?: (id: string) => void;
  onSaveMapping?: (id: string) => void;
  onSyncNow?: (id: string) => void;
  onPausedChange?: (id: string, paused: boolean) => void;
  onApiKeys?: () => void;
  /** Send request in the Request dialog (opened by Request integration and by the empty search). */
  onRequest?: (request: { name: string; reason: string }) => void;
  /** Fill the viewport height (layout-shell--viewport). Default true; turn it off inside a framed preview. */
  viewport?: boolean;
  /**
   * Draw the page's own chrome (AppHeader, SideNav when wide, the nav Drawer when narrow). Default true.
   * Set false inside an app shell that gives the header and nav; the page then renders only its main.
   */
  chrome?: boolean;
}

/*
 * Narrow = below --grid-breakpoint-md (64rem), read at runtime. Below it the SideNav moves into a Drawer
 * opened from AppHeader's Menu button, and the Configure panel fills the screen. 64rem is the fallback.
 */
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

const noop = () => {};

const RECORD_COLUMNS: TableColumn[] = [
  { key: "source", header: "Northwind" },
  { key: "target", header: "Sends to" },
];

const STATUS_COLUMNS: TableColumn[] = [
  { key: "source", header: "Northwind" },
  { key: "target", header: "Becomes" },
];

const ACTIVITY_COLUMNS: TableColumn[] = [
  { key: "time", header: "Time" },
  { key: "event", header: "Event" },
  { key: "result", header: "Result", align: "end" },
];

/**
 * Integrations page: a PageHeader (connected and available counts, API keys, Request integration) over a
 * kit IntegrationPicker in three columns. Connected tiles carry a sync Switch and a menu (Configure, Sync
 * now, View sync log, Pause, Disconnect); available tiles carry Connect, which opens a Modal (account,
 * entity access, permissions) before handing off to the provider. Configure opens a Drawer with Mapping,
 * Sync rules and Activity tabs, Disconnect behind a danger AlertDialog, Cancel and Save mapping.
 */
export function IntegrationsPattern({
  items: initialItems = INTEGRATIONS,
  attention = false,
  loading = false,
  defaultQuery = "",
  defaultConnectId,
  defaultConfigureId,
  onConnect,
  onDisconnect = noop,
  onSaveMapping = noop,
  onSyncNow = noop,
  onPausedChange = noop,
  onApiKeys = noop,
  onRequest = noop,
  viewport = true,
  chrome = true,
}: IntegrationsPatternProps) {
  const narrow = useNarrow();
  const uid = useId();
  const [items, setItems] = useState<IntegrationItem[]>(() => (attention ? withAttention(initialItems) : initialItems));
  const [query, setQuery] = useState(defaultQuery);
  const [category, setCategory] = useState("all");
  const [navOpen, setNavOpen] = useState(false);
  const [connectingId, setConnectingId] = useState<string | undefined>();
  const [announcement, setAnnouncement] = useState("");

  // Connect dialog
  const [connectId, setConnectId] = useState<string | null>(defaultConnectId ?? null);
  const [account, setAccount] = useState(CONNECT_ACCOUNTS[0].value);
  const [access, setAccess] = useState<"all" | "selected">("selected");
  const [entities, setEntities] = useState<string[]>(DEFAULT_ENTITIES);
  const [optional, setOptional] = useState<string[]>([]);

  // Configure panel
  const [configureId, setConfigureId] = useState<string | null>(defaultConfigureId ?? null);
  const [tab, setTab] = useState<IntegrationsTab>("mapping");
  const [records, setRecords] = useState<Record<string, string>>(() => Object.fromEntries(RECORDS.map((row) => [row.id, row.target])));
  const [statuses, setStatuses] = useState<Record<string, string>>(() => Object.fromEntries(STATUSES.map((row) => [row.id, row.target])));
  const [frequency, setFrequency] = useState("15m");

  // Request dialog
  const [requestOpen, setRequestOpen] = useState(false);
  const [requestName, setRequestName] = useState("");
  const [requestReason, setRequestReason] = useState("");
  const [requestError, setRequestError] = useState(false);
  /** The provider just requested: the dialog shows its sent state until Done. */
  const [requestSent, setRequestSent] = useState<string | null>(null);

  // Disconnect confirm (from a tile menu or from the panel)
  const [disconnectId, setDisconnectId] = useState<string | null>(null);

  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), []);

  const byId = (id: string | null) => (id ? items.find((item) => item.id === id) : undefined);
  const connecting = byId(connectId);
  const configuring = byId(configureId);
  const disconnecting = byId(disconnectId);
  const connected = items.filter((item) => item.status === "connected" || item.status === "attention").length;
  const subtitle = `${connected} connected · ${items.length} available · ${PAGE.note}`;
  const showAttention = items.some((item) => item.id === ATTENTION_ID && item.status === "attention");

  function update(id: string, patch: Partial<IntegrationItem>) {
    setItems((list) => list.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }

  function later(run: () => void, ms: number) {
    timers.current.push(window.setTimeout(run, ms));
  }

  function openConnect(id: string) {
    setAccount(CONNECT_ACCOUNTS[0].value);
    setAccess("selected");
    setEntities(DEFAULT_ENTITIES);
    setOptional([]);
    setConnectId(id);
  }

  function continueConnect() {
    if (!connecting) return;
    const id = connecting.id;
    const settings = {
      account,
      access,
      entities: access === "all" ? ENTITIES.map((entity) => entity.value) : entities,
      permissions: PERMISSIONS.filter((p) => p.required || optional.includes(p.id)).map((p) => p.id),
    };
    setConnectId(null);
    if (onConnect) {
      onConnect(id, settings);
      return;
    }
    // Demo: the provider hand-off comes back after a moment.
    setConnectingId(id);
    later(() => {
      setConnectingId(undefined);
      update(id, { status: "connected", meta: "Synced just now", tag: undefined });
      setAnnouncement(`${connecting.name} connected`);
    }, 1600);
  }

  function syncNow(item: IntegrationItem) {
    onSyncNow(item.id);
    update(item.id, { meta: "Syncing…" });
    setAnnouncement(`Syncing ${item.name}`);
    later(() => {
      update(item.id, { meta: "Synced just now", ...(item.status === "attention" ? { status: "connected" } : {}) });
      setAnnouncement(`${item.name} synced`);
    }, 1200);
  }

  function setPaused(id: string, paused: boolean) {
    const item = byId(id);
    onPausedChange(id, paused);
    update(id, { paused });
    if (item) setAnnouncement(paused ? `${item.name} sync paused` : `${item.name} sync resumed`);
  }

  function openConfigure(id: string, start: IntegrationsTab = "mapping") {
    setTab(start);
    setConfigureId(id);
  }

  function onTileAction(id: string, action: string) {
    const item = byId(id);
    if (!item) return;
    if (action === "configure") openConfigure(id);
    else if (action === "log") openConfigure(id, "activity");
    else if (action === "sync") syncNow(item);
    else if (action === "pause") setPaused(id, true);
    else if (action === "resume") setPaused(id, false);
    else if (action === "disconnect") setDisconnectId(id);
  }

  function confirmDisconnect() {
    if (!disconnecting) return;
    onDisconnect(disconnecting.id);
    update(disconnecting.id, { status: "available", meta: undefined, paused: false });
    setAnnouncement(`${disconnecting.name} disconnected`);
    setDisconnectId(null);
    setConfigureId(null);
  }

  function saveMapping() {
    if (!configuring) return;
    onSaveMapping(configuring.id);
    setAnnouncement(`${configuring.name} mapping saved`);
    setConfigureId(null);
  }

  /** Opens the Request dialog; from the empty search, the search text fills the provider name. */
  function openRequest(prefill = "") {
    setRequestName(prefill);
    setRequestReason("");
    setRequestError(false);
    setRequestSent(null);
    setRequestOpen(true);
  }

  // The sent state replaces the form and its Send button, so focus moves to Done.
  useEffect(() => {
    if (requestOpen && requestSent) document.getElementById(`${uid}-request-done`)?.focus();
  }, [requestOpen, requestSent, uid]);

  // A name that is already in the catalogue: show it there instead of a request (coming soon may still be requested).
  const existing = findExisting(items, requestName);
  const existingNotice = existing ? existingKind(existing) : null;
  const blocksRequest = existingNotice === "available" || existingNotice === "connected";

  /** The match notice's action: Connect opens the Connect dialog, Configure opens the panel. */
  function openExisting() {
    if (!existing) return;
    const { id } = existing;
    const connect = existingNotice === "available";
    setRequestOpen(false);
    // Next tick: the Request dialog hands focus back to its trigger first, so the next dialog returns it there too.
    later(() => (connect ? openConnect(id) : openConfigure(id)), 0);
  }

  function sendRequest() {
    if (blocksRequest) return;
    const name = requestName.trim();
    if (!name) {
      setRequestError(true);
      return;
    }
    onRequest({ name, reason: requestReason.trim() });
    setRequestSent(name);
    setAnnouncement(REQUEST.sentAnnouncement(name, PAGE.email));
  }

  const headerActions = (
    <>
      <Button appearance="outline" mode="neutral" iconStart="Lock" onClick={onApiKeys}>
        {PAGE.apiKeys}
      </Button>
      <Button appearance="solid" mode="primary" iconStart="Plus" onClick={() => openRequest()}>
        {PAGE.request}
      </Button>
    </>
  );

  const main = (
    <main className="layout-content integrations-pattern__content">
      <PageHeader title={PAGE.title} subtitle={subtitle} actions={headerActions} />

      {showAttention ? (
        <Alert
          variant="warning"
          placement="page"
          title={ATTENTION_ALERT.title}
          action={{ label: ATTENTION_ALERT.action, appearance: "outline", icon: "RefreshCw", onClick: () => syncNow(byId(ATTENTION_ID)!) }}
        >
          {ATTENTION_ALERT.body}
        </Alert>
      ) : null}

      <IntegrationPicker
        title={PAGE.title}
        hideHeader
        columns={3}
        items={items}
        categories={CATEGORIES}
        showConnected
        query={query}
        onQueryChange={setQuery}
        category={category}
        onCategoryChange={setCategory}
        connectingId={connectingId}
        onConnect={openConnect}
        onPausedChange={setPaused}
        tileMenu={tileMenu}
        onTileAction={onTileAction}
        onRequest={() => openRequest(query.trim())}
        loading={loading}
      />

      <p role="status" className="integrations-pattern__sr-only">
        {announcement}
      </p>
    </main>
  );

  return (
    <>
      {chrome ? (
        <div className={["layout-shell integrations-pattern", viewport ? "layout-shell--viewport" : ""].filter(Boolean).join(" ")}>
          <AppHeader
            className="integrations-pattern__header"
            title={PAGE.product}
            radius="none"
            search={false}
            actions={<Avatar name={PAGE.account.name} initials={PAGE.account.initials} size="sm" />}
            end={
              narrow ? (
                <IconButton icon="Menu" ariaLabel="Open navigation" size="md" appearance="ghost" mode="neutral" onClick={() => setNavOpen(true)} />
              ) : undefined
            }
          />
          {narrow ? (
            <>
              <Drawer open={navOpen} onClose={() => setNavOpen(false)} side="left" title={PAGE.product}>
                <SideNav title={PAGE.product} showHeader={false} radius="md" groups={NAV} />
              </Drawer>
              {main}
            </>
          ) : (
            <div className="layout-app">
              <SideNav title={PAGE.product} showHeader={false} radius="none" groups={NAV} account={PAGE.account} />
              {main}
            </div>
          )}
        </div>
      ) : (
        main
      )}

      <Modal
        open={Boolean(connecting)}
        title={connecting ? CONNECT.title(connecting.name) : ""}
        description={connecting ? CONNECT.description(connecting.name) : undefined}
        size="md"
        onClose={() => setConnectId(null)}
        footer={
          connecting ? (
            <>
              <Button size="sm" appearance="outline" mode="neutral" onClick={() => setConnectId(null)}>
                {CONNECT.cancel}
              </Button>
              <Button
                size="sm"
                appearance="solid"
                mode="primary"
                iconEnd="ExternalLink"
                disabled={access === "selected" && entities.length === 0}
                onClick={continueConnect}
              >
                {CONNECT.continue(connecting.name)}
              </Button>
            </>
          ) : null
        }
      >
        {connecting ? (
          <div className="integrations-pattern__stack">
            <Field label={CONNECT.accountLabel} htmlFor={`${uid}-account`} hint={CONNECT.accountHint}>
              <Select id={`${uid}-account`} options={CONNECT_ACCOUNTS} value={account} onChange={(value) => setAccount(value as string)} />
            </Field>
            <RadioGroup
              name={`${uid}-access`}
              legend={CONNECT.accessLegend}
              layout="card"
              options={accessOptions(entities)}
              value={access}
              onChange={(value) => setAccess(value as "all" | "selected")}
            />
            {access === "selected" ? (
              <Field label="Entities" htmlFor={`${uid}-entities`} error={entities.length === 0 ? "Pick at least one entity." : undefined}>
                <Select
                  id={`${uid}-entities`}
                  multiple
                  maxVisible={2}
                  options={ENTITIES}
                  value={entities}
                  onChange={(value) => setEntities(value as string[])}
                />
              </Field>
            ) : null}
            <FieldSet legend={CONNECT.permissionsLegend} description={CONNECT.permissionsHint}>
              {PERMISSIONS.map((permission) => (
                <div key={permission.id} className="integrations-pattern__permission">
                  <Checkbox
                    id={`${uid}-perm-${permission.id}`}
                    label={permission.label}
                    describedBy={`${uid}-perm-${permission.id}-hint`}
                    checked={permission.required || optional.includes(permission.id)}
                    disabled={permission.required}
                    onChange={(on) =>
                      setOptional((list) => (on ? [...list, permission.id] : list.filter((id) => id !== permission.id)))
                    }
                  />
                  <span id={`${uid}-perm-${permission.id}-hint`} className="integrations-pattern__hint">
                    {permission.hint}
                  </span>
                  {permission.required ? (
                    <Badge size="sm" tone="neutral" className="integrations-pattern__required">
                      {CONNECT.required}
                    </Badge>
                  ) : null}
                </div>
              ))}
            </FieldSet>
            <p className="integrations-pattern__hint">{CONNECT.handoff(connecting.name)}</p>
          </div>
        ) : (
          <span />
        )}
      </Modal>

      <Modal
        open={requestOpen}
        title={requestSent ? REQUEST.sentTitle : REQUEST.title}
        description={requestSent ? REQUEST.sentDescription(PAGE.email) : REQUEST.description}
        tone={requestSent ? "success" : "neutral"}
        size="sm"
        onClose={() => setRequestOpen(false)}
        footer={
          requestSent ? (
            <Button id={`${uid}-request-done`} size="sm" appearance="solid" mode="primary" onClick={() => setRequestOpen(false)}>
              {REQUEST.done}
            </Button>
          ) : (
            <>
              <Button size="sm" appearance="outline" mode="neutral" onClick={() => setRequestOpen(false)}>
                {REQUEST.cancel}
              </Button>
              {/* Already in the catalogue: the notice carries the action, so there is nothing to send. */}
              {blocksRequest ? null : (
                <Button size="sm" appearance="solid" mode="primary" iconStart="Send" onClick={sendRequest}>
                  {REQUEST.send}
                </Button>
              )}
            </>
          )
        }
      >
        {requestSent ? (
          <p className="integrations-pattern__body">{REQUEST.sentBody(requestSent)}</p>
        ) : (
          <form
            className="integrations-pattern__stack"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              sendRequest();
            }}
          >
            <Field label={REQUEST.nameLabel} htmlFor={`${uid}-request-name`} required error={requestError ? REQUEST.nameError : undefined}>
              <Input
                id={`${uid}-request-name`}
                placeholder={REQUEST.namePlaceholder}
                value={requestName}
                error={requestError}
                onChange={(value) => {
                  setRequestName(value);
                  if (requestError && value.trim()) setRequestError(false);
                }}
              />
            </Field>
            {existing && existingNotice ? (
              <Alert
                variant="info"
                placement="inline"
                title={REQUEST.existing[existingNotice].title(existing.name)}
                action={
                  existingNotice === "comingSoon"
                    ? undefined
                    : { label: REQUEST.existing[existingNotice].action ?? "", onClick: openExisting }
                }
              >
                {REQUEST.existing[existingNotice].body}
              </Alert>
            ) : null}
            {blocksRequest ? null : (
              <Field label={REQUEST.reasonLabel} htmlFor={`${uid}-request-reason`} hint={REQUEST.reasonHint} optional>
                <Textarea id={`${uid}-request-reason`} rows={3} value={requestReason} onChange={setRequestReason} />
              </Field>
            )}
          </form>
        )}
      </Modal>

      <Drawer
        open={Boolean(configuring)}
        title={configuring?.name ?? PAGE.title}
        description={configuring ? CONFIGURE.description(configuring.name) : undefined}
        size="lg"
        fullScreenBelow="md"
        onClose={() => setConfigureId(null)}
        footerStart={
          configuring ? (
            <Button size="sm" appearance="ghost" mode="danger" iconStart="Unplug" onClick={() => setDisconnectId(configuring.id)}>
              {CONFIGURE.disconnect}
            </Button>
          ) : null
        }
        footer={
          configuring ? (
            <>
              <Button size="sm" appearance="outline" mode="neutral" onClick={() => setConfigureId(null)}>
                {CONFIGURE.cancel}
              </Button>
              <Button size="sm" appearance="solid" mode="primary" onClick={saveMapping}>
                {CONFIGURE.save}
              </Button>
            </>
          ) : null
        }
      >
        {configuring ? (
          <Tabs
            ariaLabel={CONFIGURE.tabsLabel}
            size="sm"
            value={tab}
            onChange={(next) => setTab(next as IntegrationsTab)}
            items={[
              {
                id: "mapping",
                label: CONFIGURE.mapping,
                content: (
                  <div className="integrations-pattern__stack">
                    <Section
                      size="sm"
                      headingLevel={3}
                      title={CONFIGURE.recordsTitle}
                      description={CONFIGURE.recordsHint}
                      actions={
                        <Button size="sm" appearance="ghost" mode="neutral" iconStart="Plus">
                          {CONFIGURE.addRule}
                        </Button>
                      }
                    >
                      <Table
                        size="sm"
                        stack
                        columns={RECORD_COLUMNS}
                        rows={RECORDS.map((row) => ({
                          id: row.id,
                          source: row.label,
                          target: (
                            <Select
                              id={`${uid}-record-${row.id}`}
                              size="sm"
                              ariaLabel={`${configuring.name} record for ${row.label}`}
                              options={RECORD_TARGETS}
                              value={records[row.id]}
                              onChange={(value) => setRecords((map) => ({ ...map, [row.id]: value as string }))}
                            />
                          ),
                        }))}
                      />
                    </Section>
                    <Section size="sm" headingLevel={3} title={CONFIGURE.statusTitle} description={CONFIGURE.statusHint}>
                      <Table
                        size="sm"
                        stack
                        columns={STATUS_COLUMNS}
                        rows={STATUSES.map((row) => ({
                          id: row.id,
                          source: (
                            <Badge size="sm" tone={row.tone}>
                              {row.label}
                            </Badge>
                          ),
                          target: (
                            <Select
                              id={`${uid}-status-${row.id}`}
                              size="sm"
                              ariaLabel={`${configuring.name} status for ${row.label}`}
                              options={STATUS_TARGETS}
                              value={statuses[row.id]}
                              onChange={(value) => setStatuses((map) => ({ ...map, [row.id]: value as string }))}
                            />
                          ),
                        }))}
                      />
                    </Section>
                  </div>
                ),
              },
              {
                id: "rules",
                label: CONFIGURE.rules,
                content: (
                  <div className="integrations-pattern__stack">
                    <FieldSet legend={CONFIGURE.rulesLegend} description={CONFIGURE.rulesHint}>
                      {RULES.map((rule) => (
                        <Checkbox key={rule.id} id={`${uid}-rule-${rule.id}`} label={rule.label} defaultChecked={rule.defaultChecked} />
                      ))}
                    </FieldSet>
                    <Field label={CONFIGURE.frequency} htmlFor={`${uid}-frequency`}>
                      <Select id={`${uid}-frequency`} options={FREQUENCIES} value={frequency} onChange={(value) => setFrequency(value as string)} />
                    </Field>
                  </div>
                ),
              },
              {
                id: "activity",
                label: CONFIGURE.activity,
                count: CONFIGURE.activityCount,
                content: (
                  <Table
                    size="sm"
                    caption={CONFIGURE.activityLabel}
                    columns={ACTIVITY_COLUMNS}
                    rows={ACTIVITY.map((row) => ({
                      id: row.id,
                      time: row.time,
                      event: row.event,
                      result: (
                        <Badge size="sm" tone={row.tone}>
                          {row.result}
                        </Badge>
                      ),
                    }))}
                  />
                ),
              },
            ]}
          />
        ) : (
          <span />
        )}
      </Drawer>

      <AlertDialog
        open={Boolean(disconnecting)}
        tone="danger"
        title={disconnecting ? DISCONNECT.title(disconnecting.name) : ""}
        description={DISCONNECT.description}
        consequences={[...DISCONNECT.consequences]}
        cancelLabel={DISCONNECT.cancel}
        actionLabel={DISCONNECT.action}
        actionVariant="danger"
        onCancel={() => setDisconnectId(null)}
        onAction={confirmDisconnect}
      />
    </>
  );
}
