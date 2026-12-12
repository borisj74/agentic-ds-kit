"use client";

import { useId, useState, type ReactNode } from "react";
import { Plug } from "lucide-react";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/Card";
import { Checkbox } from "../../ui/Checkbox";
import { Field } from "../../ui/Field";
import { ListView, type ListViewItem } from "../../ui/ListView";
import { Section } from "../../ui/Section";
import { Select } from "../../ui/Select";
import {
  AVAILABLE_APPS,
  CONNECTED_APPS,
  CONNECTED_NOTE,
  CONNECTED_SUMMARY,
  FREQUENCY_OPTIONS,
  PAYOUT_OPTIONS,
  STRIPE_FACTS,
  STRIPE_SYNC_DRAFT,
  STRIPE_SYNC_LABELS,
  STRIPE_SYNC_SAVED,
  type IntegrationId,
} from "./settings-data";

export type IntegrationLogos = Partial<Record<IntegrationId, ReactNode>>;

export interface IntegrationsSettingsProps {
  narrow?: boolean;
  /** Each app's own mark on the row's logo tile. Without one, the row shows a Plug icon. */
  logos?: IntegrationLogos;
  /** Save sync settings in Stripe's open row: the page's one solid primary. */
  onSave?: () => void;
  onCancel?: () => void;
  /** Reconnect (a connected row) or Connect (an app to add). */
  onConnect?: (id: IntegrationId) => void;
}

type SyncKey = keyof typeof STRIPE_SYNC_SAVED;
const SYNC_KEYS = Object.keys(STRIPE_SYNC_SAVED) as SyncKey[];

/** The row's leading mark: the app's logo on the tile, or the Plug icon when none was passed. */
function mark(logos: IntegrationLogos | undefined, id: IntegrationId): Pick<ListViewItem, "logo" | "icon"> {
  const logo = logos?.[id];
  return logo != null ? { logo } : { icon: Plug };
}

/**
 * Integrations page (workspace): connected apps in one kit ListView, each with its own mark, Stripe's sync
 * settings open in place under its row and ending in their own save row (the one solid primary). Slack needs
 * a reconnect. Then Add an app: three Card tiles in a row when wide, one divided list when narrow.
 */
export function IntegrationsSettings({ narrow = false, logos, onSave, onCancel, onConnect }: IntegrationsSettingsProps) {
  const uid = useId();
  const [saved, setSaved] = useState(STRIPE_SYNC_SAVED);
  const [draft, setDraft] = useState(STRIPE_SYNC_DRAFT);
  const changes = SYNC_KEYS.filter((key) => draft[key] !== saved[key]).map((key) => STRIPE_SYNC_LABELS[key]);
  const frequencyLabel = (value: string) => FREQUENCY_OPTIONS.find((option) => option.value === value)?.label ?? value;
  const size = narrow ? "lg" : "md";

  const stripeDetail = (
    <div className="settings-pattern__detail">
      <dl className="settings-pattern__facts">
        {STRIPE_FACTS.map((fact) => (
          <div key={fact.label} className="settings-pattern__fact">
            <dt className="settings-pattern__caption">{fact.label}</dt>
            <dd className={fact.strong ? "settings-pattern__strong" : "settings-pattern__muted settings-pattern__value"}>{fact.value}</dd>
          </div>
        ))}
      </dl>
      <div className="settings-pattern__sync-fields">
        <Field
          label={STRIPE_SYNC_LABELS.frequency}
          htmlFor={`${uid}-frequency`}
          changed={draft.frequency !== saved.frequency}
          hint={draft.frequency !== saved.frequency ? `Was ${frequencyLabel(saved.frequency).toLowerCase()}` : undefined}
        >
          <Select
            id={`${uid}-frequency`}
            size={narrow ? "lg" : "md"}
            options={FREQUENCY_OPTIONS}
            value={draft.frequency}
            onChange={(value) => setDraft({ ...draft, frequency: String(value) })}
          />
        </Field>
        <Field label={STRIPE_SYNC_LABELS.payout} htmlFor={`${uid}-payout`} hint="Where Stripe payouts are recorded">
          <Select
            id={`${uid}-payout`}
            size={narrow ? "lg" : "md"}
            options={PAYOUT_OPTIONS}
            value={draft.payout}
            onChange={(value) => setDraft({ ...draft, payout: String(value) })}
          />
        </Field>
      </div>
      <div className="settings-pattern__checks">
        <Checkbox
          id={`${uid}-mark-paid`}
          label={STRIPE_SYNC_LABELS.markPaid}
          checked={draft.markPaid}
          onChange={(checked) => setDraft({ ...draft, markPaid: checked })}
        />
        <span className="settings-pattern__check">
          <Checkbox
            id={`${uid}-credit-notes`}
            label={STRIPE_SYNC_LABELS.creditNotes}
            describedBy={`${uid}-credit-notes-hint`}
            checked={draft.creditNotes}
            onChange={(checked) => setDraft({ ...draft, creditNotes: checked })}
          />
          <span className="settings-pattern__caption settings-pattern__check-hint" id={`${uid}-credit-notes-hint`}>
            {draft.creditNotes ? "On: each Stripe refund becomes a credit note" : "Off: refunds show on the invoice only"}
          </span>
        </span>
      </div>
      {/* The card's own save row, as on Security: the page's one solid primary. */}
      <div className="settings-pattern__row settings-pattern__row--center settings-pattern__ruled">
        <span className="settings-pattern__line" role="status">
          <span className="settings-pattern__strong">
            {changes.length === 0 ? "All changes saved" : `${changes.length} unsaved change${changes.length > 1 ? "s" : ""}`}
          </span>
          {changes.length === 0 || narrow ? null : <span className="settings-pattern__muted">{changes.join(", ")}</span>}
        </span>
        <span className={narrow ? "settings-pattern__actions settings-pattern__actions--stack" : "settings-pattern__actions"}>
          <Button
            appearance="outline"
            mode="neutral"
            size={narrow ? "lg" : "md"}
            disabled={changes.length === 0}
            onClick={() => {
              setDraft(saved);
              onCancel?.();
            }}
          >
            Cancel
          </Button>
          <Button
            size={narrow ? "lg" : "md"}
            disabled={changes.length === 0}
            onClick={() => {
              setSaved(draft);
              onSave?.();
            }}
          >
            Save sync settings
          </Button>
        </span>
      </div>
    </div>
  );

  const connected: ListViewItem[] = CONNECTED_APPS.map((app) => ({
    id: app.id,
    ...mark(logos, app.id),
    primary: app.name,
    // Narrow, the sync times end the second line, so the trail keeps only the Badge and the copy keeps its width.
    secondary: narrow ? app.short : app.secondary,
    note: narrow ? app.sync : undefined,
    badge: app.status === "connected" ? "Connected" : "Reconnect needed",
    badgeTone: app.status === "connected" ? "success" : "warning",
    meta: narrow ? undefined : app.sync,
    primaryAction: app.status === "reconnect" ? { id: "reconnect", label: "Reconnect", actionLabel: `Reconnect ${app.name}` } : undefined,
    detail: app.id === "stripe" ? stripeDetail : undefined,
  }));

  const available = (apps: typeof AVAILABLE_APPS): ListViewItem[] =>
    apps.map((app) => ({
      id: app.id,
      ...mark(logos, app.id),
      primary: app.name,
      secondary: app.secondary,
      primaryAction: { id: "connect", label: "Connect", actionLabel: `Connect ${app.name}` },
    }));

  const connect = (itemId: string) => onConnect?.(itemId as IntegrationId);

  return (
    <div className="layout-content">
      <div className="settings-pattern__stack settings-pattern__integrations">
        <Section title="Connected" size="sm" description={narrow ? CONNECTED_SUMMARY : `${CONNECTED_SUMMARY} · ${CONNECTED_NOTE}`}>
          <Card flush>
            <ListView
              label="Connected apps"
              size={size}
              flush
              items={connected}
              defaultExpanded={["stripe"]}
              onAction={connect}
            />
          </Card>
        </Section>

        <Section title="Add an app" size="sm">
          {narrow ? (
            <Card flush>
              <ListView label="Apps you can add" size="md" flush items={available(AVAILABLE_APPS)} onAction={connect} />
            </Card>
          ) : (
            <ul className="layout-split layout-split--thirds settings-pattern__tiles" aria-label="Apps you can add">
              {AVAILABLE_APPS.map((app) => (
                <li key={app.id}>
                  <Card flush>
                    <ListView label={app.name} size="xs" flush items={available([app])} onAction={connect} />
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
    </div>
  );
}
