"use client";

import { useEffect, useRef, useState } from "react";
import { AgentAccess, type AgentAccessActivity, type AgentAccessFieldValue, type AgentAccessScope, type AgentAccessSystem } from "agentic-ds-kit";
import styles from "./BlockDemo.module.css";
import { DemoActions } from "../../components/DemoActions";
import {
  AGENT_ACCESS_ACTIVITY,
  AGENT_ACCESS_HEADLINE,
  AGENT_ACCESS_HISTORY,
  AGENT_ACCESS_META,
  AGENT_ACCESS_NEW_ACTIVITY,
  AGENT_ACCESS_SAVED,
  AGENT_ACCESS_SYSTEMS,
} from "@/lib/blocks/agent-access.sample";

const REPLAY_MS = 700;
const SAMPLE_DETAIL = "Stripe: refunds up to $300 each (was $250), disputed invoices always ask first";

/** Writes one field's value and marks it changed when it differs from the saved value. */
function withField(systems: AgentAccessSystem[], systemId: string, fieldId: string, value: AgentAccessFieldValue, saved: Record<string, AgentAccessFieldValue>) {
  return systems.map((system) =>
    system.id !== systemId
      ? system
      : {
          ...system,
          rules: system.rules?.map((parts) =>
            parts.map((part) =>
              typeof part !== "string" && part.id === fieldId ? ({ ...part, value, changed: value !== saved[fieldId] } as typeof part) : part,
            ),
          ),
        },
  );
}

/** Every field set back to its saved value, unmarked. */
function withSaved(systems: AgentAccessSystem[], saved: Record<string, AgentAccessFieldValue>) {
  return systems.map((system) => ({
    ...system,
    rules: system.rules?.map((parts) =>
      parts.map((part) => (typeof part === "string" ? part : ({ ...part, value: saved[part.id] ?? part.value, changed: false } as typeof part))),
    ),
  }));
}

/** Every changed field unmarked: the current values become the saved ones. */
function savedValues(systems: AgentAccessSystem[]) {
  const values: Record<string, AgentAccessFieldValue> = {};
  for (const system of systems) for (const parts of system.rules ?? []) for (const part of parts) if (typeof part !== "string") values[part.id] = part.value;
  return values;
}

/**
 * AgentAccess with the sample Collections agent and its unsaved Stripe edit. Fields and scopes edit in
 * place, Save and Discard settle them, and Replay plays the live changes from the start: the edit's
 * dots fade in and a new blocked refund rises into This week. The first load is still.
 */
export function AgentAccessDemo() {
  const [systems, setSystems] = useState<AgentAccessSystem[]>(AGENT_ACCESS_SYSTEMS);
  const [saved, setSaved] = useState<Record<string, AgentAccessFieldValue>>(AGENT_ACCESS_SAVED);
  const [scopes, setScopes] = useState<Record<string, AgentAccessScope>>({});
  const [activity, setActivity] = useState<AgentAccessActivity[]>(AGENT_ACCESS_ACTIVITY);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const scopeChanges = Object.keys(scopes).length;
  const fieldChanges = systems.flatMap((system) => (system.rules ?? []).flat()).filter((part) => typeof part !== "string" && part.changed).length;
  const pristineSample = systems === AGENT_ACCESS_SYSTEMS;

  const replay = () => {
    clearTimeout(timer.current);
    setScopes({});
    setSaved(AGENT_ACCESS_SAVED);
    setActivity(AGENT_ACCESS_ACTIVITY);
    setSystems(withSaved(AGENT_ACCESS_SYSTEMS, AGENT_ACCESS_SAVED));
    timer.current = setTimeout(() => {
      setSystems(AGENT_ACCESS_SYSTEMS);
      setActivity([AGENT_ACCESS_NEW_ACTIVITY, ...AGENT_ACCESS_ACTIVITY]);
      setStatus("2 unsaved changes; a new refund was blocked");
    }, REPLAY_MS);
  };

  return (
    <>
      <AgentAccess
        name="Collections agent"
        badge="Active"
        headline={AGENT_ACCESS_HEADLINE}
        meta={AGENT_ACCESS_META}
        onRevokeAll={() => setStatus("Would ask before revoking all access")}
        onAddConnection={() => setStatus("Would open Add connection")}
        systems={systems.map((system) => (scopes[system.id] ? { ...system, scope: scopes[system.id] } : system))}
        onScopeChange={(id, scope) => {
          const original = systems.find((system) => system.id === id)?.scope;
          setScopes((current) => {
            const next = { ...current };
            if (scope === original) delete next[id];
            else next[id] = scope;
            return next;
          });
        }}
        onFieldChange={(systemId, fieldId, value) => setSystems((current) => withField(current, systemId, fieldId, value, saved))}
        onRevoke={(id) => setStatus(`Would ask before revoking ${id}`)}
        activity={activity}
        activityMeta={`${activity.length + 12} actions · ${activity.filter((item) => item.state === "blocked").length} blocked`}
        history={AGENT_ACCESS_HISTORY}
        unsavedCount={fieldChanges + scopeChanges}
        unsavedDetail={pristineSample ? SAMPLE_DETAIL : undefined}
        savedAt="02 Dec by Priya Shah"
        saving={saving}
        onSave={() => {
          setSaving(true);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => {
            const values = savedValues(systems);
            setSaved(values);
            setSystems((current) => withSaved(current, values).map((system) => (scopes[system.id] ? { ...system, scope: scopes[system.id] } : system)));
            setScopes({});
            setSaving(false);
            setStatus("Changes saved");
          }, REPLAY_MS);
        }}
        onDiscard={() => {
          setSystems((current) => withSaved(current, saved));
          setScopes({});
          setStatus("Changes discarded");
        }}
      />
      <DemoActions actions={[{ label: "Replay", icon: "Play", onClick: replay }]} />
      <p role="status" className={styles.srOnly}>
        {status}
      </p>
    </>
  );
}
