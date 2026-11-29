"use client";

import { useId, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { ArrowLeft, Bell, Brain, Menu, MessageCircle, CreditCard, Plug, Settings, Shield, SlidersHorizontal } from "lucide-react";
import { Button } from "../Button";
import { Card } from "../Card";
import { Divider } from "../Divider";
import { Drawer } from "../Drawer";
import { Empty } from "../Empty";
import { Field } from "../Field";
import { FieldSet } from "../FieldSet";
import { IconButton } from "../IconButton";
import { MemoryPanel } from "../MemoryPanel";
import { ModelPicker } from "../ModelPicker";
import { PageHeader } from "../PageHeader";
import { SaveBar } from "../SaveBar";
import { SegmentedControl } from "../SegmentedControl";
import { Select } from "../Select";
import { SideNav } from "../SideNav";
import { Skeleton } from "../Skeleton";
import { Switch } from "../Switch";
import { Textarea } from "../Textarea";
import { TileGroup } from "../TileGroup";
import type { SideNavItemData } from "../SideNav/SideNav.types";
import { cx } from "../shared/cx";
import { nisthaAttr } from "../shared/inspect";
import { SAMPLE_PREFERENCES, SAMPLE_PREFERENCE_OPTIONS, SAMPLE_USER, SAMPLE_WORKSPACE } from "./settingsPreferences.sample";
import type {
  PreferencesAppearance,
  PreferencesMemory,
  SavedPreferences,
  SettingsPreferencesDestination,
  SettingsPreferencesScreenProps,
} from "./SettingsPreferencesScreen.types";
import styles from "./SettingsPreferencesScreen.module.css";

export type {
  Preferences,
  PreferencesAppearance,
  PreferencesLanguage,
  PreferencesMemory,
  PreferencesOptions,
  PreferencesTool,
  SavedPreferences,
  SettingsPreferencesDestination,
  SettingsPreferencesScreenProps,
  SettingsPreferencesUser,
  SettingsPreferencesWorkspace,
} from "./SettingsPreferencesScreen.types";

/* Below a --grid-breakpoint-* value, read at runtime so the screen follows the token. */
function belowQuery(token: string, fallback: string): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  return `(width < ${value || fallback})`;
}

function useBelow(token: string, fallback: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia(belowQuery(token, fallback));
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia(belowQuery(token, fallback)).matches,
    () => false,
  );
}

const SECTIONS: { id: SettingsPreferencesDestination; label: string; icon: SideNavItemData["icon"] }[] = [
  { id: "general", label: "General", icon: Settings },
  { id: "preferences", label: "Preferences", icon: SlidersHorizontal },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "privacy", label: "Privacy", icon: Shield },
  { id: "billing", label: "Billing", icon: CreditCard },
  { id: "connectors", label: "Connectors", icon: Plug },
];

const APPEARANCE_ITEMS: { value: PreferencesAppearance; label: string; icon: string }[] = [
  { value: "light", label: "Light", icon: "Sun" },
  { value: "dark", label: "Dark", icon: "Moon" },
  { value: "system", label: "System", icon: "Monitor" },
];

const LABELS = {
  model: "Default model",
  language: "Language",
  appearance: "Appearance",
  tools: "Chat tools",
  enabled: "Custom instructions",
  aboutYou: "About you",
  style: "Response style",
} as const;

function savedOf(source: SettingsPreferencesScreenProps["preferences"]): SavedPreferences {
  const { model, language, appearance, tools, instructions } = source ?? SAMPLE_PREFERENCES;
  return { model, language, appearance, tools: [...tools], instructions: { ...instructions } };
}

function sameTools(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((value) => b.includes(value));
}

function changesOf(saved: SavedPreferences, draft: SavedPreferences): string[] {
  const changes: string[] = [];
  if (draft.model !== saved.model) changes.push(LABELS.model);
  if (draft.language !== saved.language) changes.push(LABELS.language);
  if (draft.appearance !== saved.appearance) changes.push(LABELS.appearance);
  if (!sameTools(draft.tools, saved.tools)) changes.push(LABELS.tools);
  if (draft.instructions.enabled !== saved.instructions.enabled) changes.push(LABELS.enabled);
  if (draft.instructions.aboutYou !== saved.instructions.aboutYou) changes.push(LABELS.aboutYou);
  if (draft.instructions.style !== saved.instructions.style) changes.push(LABELS.style);
  return changes;
}

/** A gray control-height block where a control will be; only the first one is read out. */
function ControlSkeleton({ first = false, tall = false }: { first?: boolean; tall?: boolean }) {
  return (
    <Skeleton
      shape="rect"
      height={tall ? "calc(var(--control-height-lg) * 2)" : "var(--control-height-md)"}
      label={first ? "Loading preferences" : ""}
    />
  );
}

/**
 * Screen: one person's chat preferences as a whole page. A settings SideNav (in a Drawer below
 * --grid-breakpoint-md), a PageHeader, one Card of FieldSets (default model with Auto, language,
 * appearance, chat tools, custom instructions), a Memory card, and a SaveBar. Renders its own
 * `<main>`; loading and empty are built in.
 */
export function SettingsPreferencesScreen({
  preferences,
  onSave,
  onNavigate,
  onForgetMemory,
  workspace = SAMPLE_WORKSPACE,
  user = SAMPLE_USER,
  loading = false,
  empty = false,
  className,
}: SettingsPreferencesScreenProps) {
  const uid = useId();
  const narrow = useBelow("--grid-breakpoint-md", "64rem");
  const small = useBelow("--grid-breakpoint-sm", "40rem");
  const options = preferences?.options ?? SAMPLE_PREFERENCE_OPTIONS;

  const [saved, setSaved] = useState<SavedPreferences>(() => savedOf(preferences));
  const [draft, setDraft] = useState<SavedPreferences>(() => savedOf(preferences));
  const [memories, setMemories] = useState<PreferencesMemory[]>(() => (preferences ?? SAMPLE_PREFERENCES).memories);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [navOpen, setNavOpen] = useState(false);

  // New saved preferences from the app replace the draft (adjusted while rendering, not in an effect).
  const [source, setSource] = useState(preferences);
  if (source !== preferences) {
    setSource(preferences);
    setSaved(savedOf(preferences));
    setDraft(savedOf(preferences));
    setMemories((preferences ?? SAMPLE_PREFERENCES).memories);
    setFailed(false);
  }

  const changes = changesOf(saved, draft);
  const size = small ? "lg" : "md";
  const id = (field: string) => `${uid}-${field}`;
  const noMemories = empty || memories.length === 0;

  function setInstructions(next: Partial<SavedPreferences["instructions"]>) {
    setDraft((current) => ({ ...current, instructions: { ...current.instructions, ...next } }));
    setFailed(false);
  }

  function update(next: Partial<SavedPreferences>) {
    setDraft((current) => ({ ...current, ...next }));
    setFailed(false);
  }

  async function save() {
    if (changes.length === 0 || saving) return;
    setSaving(true);
    try {
      await onSave?.(draft);
      setSaved(draft);
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void save();
  }

  function go(destination: SettingsPreferencesDestination) {
    setNavOpen(false);
    onNavigate?.(destination);
  }

  function forget(memoryId: string) {
    setMemories((current) => current.filter((memory) => memory.id !== memoryId));
    onForgetMemory?.(memoryId);
  }

  const nav = (
    <SideNav
      aria-label="Settings"
      title={workspace.name}
      markIcon={workspace.icon}
      radius="none"
      // In the Drawer the Drawer's own title and Close stand in for the brand row and its toggle.
      showHeader={!narrow}
      groups={[
        {
          label: "Settings",
          items: SECTIONS.map((section) => ({
            id: section.id,
            label: section.label,
            icon: section.icon,
            active: section.id === "preferences",
            onClick: () => go(section.id),
          })),
        },
      ]}
      footer={{ id: "app", label: "Back to app", icon: ArrowLeft, onClick: () => go("app") }}
      account={{ name: user.name, secondary: user.email, src: user.src }}
    />
  );

  const sizeAware = { size } as const;

  let general: ReactNode;
  let appearance: ReactNode;
  let tools: ReactNode;
  let instructions: ReactNode;
  if (loading) {
    general = (
      <div className={styles.stack}>
        <ControlSkeleton first />
        <ControlSkeleton />
      </div>
    );
    appearance = <ControlSkeleton />;
    tools = (
      <div className={styles.tiles}>
        {options.tools.map((tool) => (
          <Skeleton key={tool.value} shape="rect" height="calc(var(--control-height-lg) * 2)" label="" />
        ))}
      </div>
    );
    instructions = (
      <div className={styles.stack}>
        <ControlSkeleton />
        <ControlSkeleton tall />
        <ControlSkeleton tall />
      </div>
    );
  } else {
    general = (
      <div className={styles.stack}>
        <ModelPicker
          label={LABELS.model}
          size="md"
          models={options.models}
          value={draft.model}
          onValueChange={(model) => update({ model })}
        />
        <Field label={LABELS.language} htmlFor={id("language")} changed={draft.language !== saved.language}>
          <Select
            id={id("language")}
            {...sizeAware}
            searchable
            options={options.languages}
            value={draft.language}
            onChange={(value) => update({ language: String(value) })}
          />
        </Field>
      </div>
    );
    appearance = (
      <SegmentedControl
        ariaLabel={LABELS.appearance}
        items={APPEARANCE_ITEMS}
        value={draft.appearance}
        onChange={(value) => update({ appearance: value as PreferencesAppearance })}
      />
    );
    tools = (
      <TileGroup
        ariaLabel={LABELS.tools}
        selection="multiple"
        items={options.tools}
        value={draft.tools}
        onChange={(value) => update({ tools: value })}
      />
    );
    instructions = (
      <div className={styles.stack}>
        <Switch
          label="Use custom instructions"
          checked={draft.instructions.enabled}
          onChange={(enabled) => setInstructions({ enabled })}
        />
        <Field
          label={LABELS.aboutYou}
          htmlFor={id("about")}
          hint="What the assistant should know about you"
          changed={draft.instructions.aboutYou !== saved.instructions.aboutYou}
        >
          <Textarea
            id={id("about")}
            {...sizeAware}
            rows={3}
            disabled={!draft.instructions.enabled}
            value={draft.instructions.aboutYou}
            onChange={(aboutYou) => setInstructions({ aboutYou })}
          />
        </Field>
        <Field
          label={LABELS.style}
          htmlFor={id("style")}
          hint="How replies should read: length, tone, format"
          changed={draft.instructions.style !== saved.instructions.style}
        >
          <Textarea
            id={id("style")}
            {...sizeAware}
            rows={3}
            disabled={!draft.instructions.enabled}
            value={draft.instructions.style}
            onChange={(style) => setInstructions({ style })}
          />
        </Field>
      </div>
    );
  }

  const memory = (
    <Card title="Memory" description="Facts the assistant saved from your chats. Forget any of them.">
      {!loading && noMemories ? (
        <Empty
          kind="first-use"
          icon={Brain}
          title="No memories yet"
          description="As you chat, the assistant saves useful facts about you here."
          actions={
            <Button size="sm" appearance="outline" mode="neutral" iconStart={MessageCircle} onClick={() => go("chat")}>
              Start a chat
            </Button>
          }
        />
      ) : (
        <MemoryPanel
          label="Saved memories"
          items={memories}
          loading={loading}
          onDelete={forget}
          privacyNote="Only you can see these. Forgetting one removes it from future chats."
        />
      )}
    </Card>
  );

  const page = (
    <main
      className={cx("layout-canvas layout-canvas--sticky-header", styles.page)}
      aria-label="Settings: Preferences"
      aria-busy={loading || undefined}
    >
      <div className="layout-header">
        <PageHeader
          title="Preferences"
          subtitle="Personal setting · only changes it for you"
          actions={
            narrow ? (
              <IconButton
                icon={Menu}
                ariaLabel="Settings sections"
                appearance="ghost"
                mode="neutral"
                aria-expanded={navOpen}
                onClick={() => setNavOpen(true)}
              />
            ) : undefined
          }
        />
      </div>
      <div className={cx("layout-content", styles.body)}>
        <form className={styles.form} onSubmit={submit} noValidate aria-label="Preferences">
          <Card>
            <FieldSet legend="Chats" description="Your defaults for new chats. Auto picks a model for each message." layout="side">
              {general}
            </FieldSet>
            <Divider />
            <FieldSet legend={LABELS.appearance} description="Light, dark, or follow your system." layout="side">
              {appearance}
            </FieldSet>
            <Divider />
            <FieldSet legend={LABELS.tools} description="Tools the assistant may use in new chats." layout="side">
              {tools}
            </FieldSet>
            <Divider />
            <FieldSet
              legend={LABELS.enabled}
              description="Tell the assistant about you and how you like replies."
              layout="side"
            >
              {instructions}
            </FieldSet>
          </Card>
        </form>
        {memory}
      </div>
      {loading ? null : (
        <SaveBar
          state={failed ? "error" : changes.length ? "dirty" : "saved"}
          changes={changes}
          message={failed ? "Not saved. Try again." : undefined}
          saving={saving}
          onDiscard={() => {
            setDraft(saved);
            setFailed(false);
          }}
          onSave={() => void save()}
        />
      )}
    </main>
  );

  return (
    <div
      {...nisthaAttr("settings-preferences")}
      className={cx("layout-shell layout-shell--inset layout-shell--viewport", styles.shell, className)}
    >
      <div className={cx("layout-app", narrow && styles.appNarrow)}>
        {narrow ? null : nav}
        {page}
      </div>
      {narrow ? (
        <Drawer open={navOpen} onClose={() => setNavOpen(false)} side="left" size="sm" title={workspace.name} eyebrow="Settings">
          {nav}
        </Drawer>
      ) : null}
    </div>
  );
}
