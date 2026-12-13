"use client";

import { useId, useRef, useState, useSyncExternalStore, type FormEvent, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { User, Users } from "lucide-react";
import { AlertDialog } from "../../ui/AlertDialog";
import { Avatar } from "../../ui/Avatar";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/Card";
import { Divider } from "../../ui/Divider";
import { Field } from "../../ui/Field";
import { FieldSet } from "../../ui/FieldSet";
import { Input } from "../../ui/Input";
import { ListView, type ListViewItem } from "../../ui/ListView";
import { Meter } from "../../ui/Meter";
import { PageHeader } from "../../ui/PageHeader";
import { RadioGroup } from "../../ui/RadioGroup";
import { SaveBar } from "../../ui/SaveBar";
import { Section } from "../../ui/Section";
import { Skeleton } from "../../ui/Skeleton";
import { Switch } from "../../ui/Switch";
import { SettingsPattern, type SettingsSection } from "../SettingsPattern";
import {
  ACCOUNT_COPY,
  DELETE_COPY,
  ICONS,
  METHODS,
  NOT_SET_UP,
  PASSWORD,
  PROFILE,
  PROTECTIONS,
  RULES,
  RULES_DRAFT,
  RULES_SAVED,
  SECURITY_COPY,
  SESSIONS,
  SSO,
  TURN_OFF,
  TWO_FACTOR,
  TWO_STEP,
  WORKSPACE_NAME,
  type RuleId,
  type TwoFactorMethod,
} from "./account-security-data";
import "./AccountSecurityPattern.css";

export type AccountSecurityState = "ready" | "loading";

export interface AccountSecurityPatternProps {
  /** ready, or loading (Skeletons in place of the checkup and the lists). Default ready. */
  state?: AccountSecurityState;
  /**
   * Settings section (controlled). Profile shows the Account page and Security the workspace Security page;
   * the other sections are the settings pattern's own. Default profile.
   */
  section?: SettingsSection | null;
  onSectionChange?: (section: SettingsSection | null) => void;
  /** Gives each settings nav row a URL. */
  sectionHref?: (section: SettingsSection) => string;
  /** Where Back to app goes. Default "/". */
  appHref?: string;
  /** Page-level actions, e.g. Ask (outline neutral, sm wide and lg narrow). */
  headerActions?: ReactNode;
  /** The Turn off two-factor AlertDialog starts open. */
  defaultTurnOffOpen?: boolean;
  /** Save changes in the SaveBar: the profile only. */
  onSaveProfile?: (profile: { name: string; email: string }) => void;
  onDiscardProfile?: () => void;
  onChangePhoto?: () => void;
  /** Update password in the open Password row. */
  onUpdatePassword?: () => void;
  onMethodChange?: (method: TwoFactorMethod) => void;
  onDownloadCodes?: () => void;
  onNewCodes?: () => void;
  /** Runs after the Turn off confirm. */
  onTurnOffTwoFactor?: () => void;
  onSignOut?: (sessionId: string) => void;
  onSignOutOthers?: () => void;
  /** Remind a member who hasn't set up two-step. */
  onRemind?: (memberId: string) => void;
  onEditSso?: () => void;
  /** Save sign-in rules, the Security page's one solid primary. */
  onSaveRules?: (rules: Record<RuleId, boolean>) => void;
  onCancelRules?: () => void;
  /** Delete workspace, after the AlertDialog confirm (you type the name). */
  onDeleteWorkspace?: () => void;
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
  return useSyncExternalStore(subscribe, () => window.matchMedia(narrowQuery()).matches, () => false);
}

const RULE_IDS = Object.keys(RULES) as RuleId[];
const unsaved = (count: number) => `${count} unsaved change${count === 1 ? "" : "s"}`;

/** ⌘/Ctrl+S submits the form it is pressed in. */
function saveShortcut(event: KeyboardEvent<HTMLFormElement>) {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
    event.preventDefault();
    event.currentTarget.requestSubmit();
  }
}

/** A checkup line: how many are on, the next thing to do, the count and a plain Meter. No card. */
function Checkup({ on, total, title, next }: { on: number; total: number; title: string; next: string }) {
  return (
    <div className="account-security-pattern__checkup">
      <div className="account-security-pattern__checkup-head">
        <div className="account-security-pattern__checkup-text">
          <h2 className="account-security-pattern__heading">{title}</h2>
          <p className="account-security-pattern__caption">{next}</p>
        </div>
        <span className="account-security-pattern__count" aria-hidden="true">{`${on} / ${total}`}</span>
      </div>
      <Meter value={Math.round((on / total) * 100)} label={title} />
    </div>
  );
}

/**
 * Account and Security for one workspace, inside the settings pattern's shell. Account (Profile marked current):
 * your profile with the one SaveBar, a checkup of your protections, then Password and Two-factor sign-in in one
 * ListView (two-factor open: method, recovery codes, Turn off through a danger AlertDialog), then your sessions.
 * Security (workspace): who has two-step, sign-in rules with their own save row, and Delete workspace. Security
 * actions act on their own; the SaveBar saves the profile only.
 */
export function AccountSecurityPattern({
  state = "ready",
  section,
  onSectionChange,
  sectionHref,
  appHref = "/",
  headerActions,
  defaultTurnOffOpen = false,
  onSaveProfile,
  onDiscardProfile,
  onChangePhoto,
  onUpdatePassword,
  onMethodChange,
  onDownloadCodes,
  onNewCodes,
  onTurnOffTwoFactor,
  onSignOut,
  onSignOutOthers,
  onRemind,
  onEditSso,
  onSaveRules,
  onCancelRules,
  onDeleteWorkspace,
}: AccountSecurityPatternProps) {
  const uid = useId();
  const narrow = useNarrow();
  const [ownSection, setOwnSection] = useState<SettingsSection | null>("profile");
  const current = section !== undefined ? section : ownSection;
  const loading = state === "loading";
  const size = narrow ? "lg" : "md";
  const id = (part: string) => `${uid}-${part}`;

  // Account: the profile, saved with the SaveBar. The demo opens with the name edited.
  const saved = { name: PROFILE.savedName, email: PROFILE.email };
  const [savedProfile, setSavedProfile] = useState(saved);
  const [profile, setProfile] = useState({ ...saved, name: PROFILE.draftName });
  const profileChanges = [
    ...(profile.name !== savedProfile.name ? ["Name"] : []),
    ...(profile.email !== savedProfile.email ? ["Email"] : []),
  ];

  // Account: security actions act on their own.
  const [method, setMethod] = useState<TwoFactorMethod>("app");
  const [twoFactorOn, setTwoFactorOn] = useState(true);
  const [turnOffOpen, setTurnOffOpen] = useState(defaultTurnOffOpen);
  const [sessions, setSessions] = useState(SESSIONS);
  const turnOffRef = useRef<HTMLDivElement>(null);

  // Security: sign-in rules with their own save row.
  const [savedRules, setSavedRules] = useState(RULES_SAVED);
  const [rules, setRules] = useState(RULES_DRAFT);
  const [reminded, setReminded] = useState(NOT_SET_UP.filter((member) => member.reminded).map((member) => member.id));
  const [deleteOpen, setDeleteOpen] = useState(false);
  const deleteRef = useRef<HTMLDivElement>(null);
  const ruleChanges = RULE_IDS.filter((rule) => rules[rule] !== savedRules[rule]);

  function goSection(next: SettingsSection | null) {
    setOwnSection(next);
    onSectionChange?.(next);
  }

  function saveProfile() {
    if (profileChanges.length === 0) return;
    setSavedProfile(profile);
    onSaveProfile?.(profile);
  }

  function submitProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    saveProfile();
  }

  /** Cancel returns focus to the button that opened the dialog. */
  function refocus(ref: RefObject<HTMLDivElement | null>, label: string) {
    requestAnimationFrame(() =>
      Array.from(ref.current?.querySelectorAll("button") ?? [])
        .find((button) => button.textContent === label)
        ?.focus(),
    );
  }

  const methodLabel = METHODS.find((option) => option.value === method)?.label ?? METHODS[0].label;

  /* ---------- Account ---------- */

  const profileFields = (
    <FieldSet legend={ACCOUNT_COPY.profileLegend} description={ACCOUNT_COPY.profileDescription}>
      <div className="account-security-pattern__photo">
        <Avatar name={profile.name} initials={PROFILE.initials} size="lg" />
        <Button appearance="outline" mode="neutral" size={narrow ? "lg" : "sm"} type="button" onClick={onChangePhoto}>
          Change photo
        </Button>
      </div>
      <div className={narrow ? "account-security-pattern__fields" : "layout-split"}>
        <Field label="Name" htmlFor={id("name")} changed={profile.name !== savedProfile.name}>
          <Input
            id={id("name")}
            size={size}
            name="name"
            autoComplete="name"
            value={profile.name}
            onChange={(next) => setProfile((value) => ({ ...value, name: next }))}
          />
        </Field>
        <Field label="Email" htmlFor={id("email")} changed={profile.email !== savedProfile.email} hint={PROFILE.emailHint}>
          <Input
            id={id("email")}
            size={size}
            name="email"
            type="email"
            autoComplete="email"
            value={profile.email}
            onChange={(next) => setProfile((value) => ({ ...value, email: next }))}
          />
        </Field>
      </div>
    </FieldSet>
  );

  const passwordDetail = (
    <div className="account-security-pattern__detail">
      <div className={narrow ? "account-security-pattern__fields" : "layout-split"}>
        <Field label="Current password" htmlFor={id("current-password")}>
          <Input id={id("current-password")} size={size} type="password" name="current-password" autoComplete="current-password" />
        </Field>
        <Field label="New password" htmlFor={id("new-password")} hint="At least 12 characters">
          <Input id={id("new-password")} size={size} type="password" name="new-password" autoComplete="new-password" />
        </Field>
      </div>
      <div className="account-security-pattern__actions">
        <Button appearance="outline" mode="neutral" size={narrow ? "lg" : "sm"} onClick={onUpdatePassword}>
          Update password
        </Button>
      </div>
    </div>
  );

  const codeButtons = (
    <span className={`account-security-pattern__actions${narrow ? " account-security-pattern__actions--fill" : ""}`}>
      {/* Wide: Download, then Make new codes; narrow: Make new codes first, as on the 390 board. */}
      {narrow ? null : (
        <Button appearance="ghost" mode="neutral" size="sm" iconStart="Download" onClick={onDownloadCodes}>
          Download
        </Button>
      )}
      <Button appearance="outline" mode="neutral" size={narrow ? "lg" : "sm"} onClick={onNewCodes}>
        Make new codes
      </Button>
      {narrow ? (
        <Button appearance="ghost" mode="neutral" size="lg" iconStart="Download" onClick={onDownloadCodes}>
          Download
        </Button>
      ) : null}
    </span>
  );

  const twoFactorDetail = (
    <div className="account-security-pattern__detail">
      <RadioGroup
        name={id("method")}
        legend="Method"
        size="sm"
        orientation={narrow ? "vertical" : "horizontal"}
        options={METHODS}
        value={method}
        onChange={(next) => {
          setMethod(next as TwoFactorMethod);
          onMethodChange?.(next as TwoFactorMethod);
        }}
      />
      <div className="account-security-pattern__codes">
        <div className="account-security-pattern__codes-head">
          <span className="account-security-pattern__line">
            <span className="account-security-pattern__strong" id={id("codes")}>
              Recovery codes
            </span>
            <Badge tone="warning" size="sm">
              {TWO_FACTOR.codesLeft}
            </Badge>
          </span>
          {narrow ? null : codeButtons}
        </div>
        {/* Composed from tokens: CodeSnippet has no codes variant. Two tabular mono columns, one code each. */}
        <ul className="account-security-pattern__code-list" aria-labelledby={id("codes")}>
          {TWO_FACTOR.codes.map((code) => (
            <li key={code} className="account-security-pattern__code">
              {code}
            </li>
          ))}
        </ul>
        <p className="account-security-pattern__caption">{TWO_FACTOR.codesHint}</p>
        {narrow ? codeButtons : null}
      </div>
      <div className="account-security-pattern__turn-off" ref={turnOffRef}>
        <p className="account-security-pattern__muted">{TWO_FACTOR.policy}</p>
        <Button appearance="ghost" mode="danger" size={narrow ? "lg" : "sm"} onClick={() => setTurnOffOpen(true)}>
          Turn off two-factor
        </Button>
      </div>
    </div>
  );

  const protections: ListViewItem[] = [
    {
      id: "password",
      icon: "Lock",
      primary: "Password",
      secondary: PASSWORD.changed,
      badge: "Set",
      badgeTone: "success",
      // Narrow drops Change: the open row is the way in.
      primaryAction: narrow ? undefined : { id: "change", label: "Change", actionLabel: "Change password" },
      detail: passwordDetail,
    },
    {
      id: "two-factor",
      icon: ICONS.twoFactor,
      primary: "Two-factor sign-in",
      secondary: twoFactorOn ? `${methodLabel} · ${TWO_FACTOR.added}` : "Off · your password alone opens your account",
      badge: twoFactorOn ? "On" : "Off",
      badgeTone: twoFactorOn ? "success" : "warning",
      detail: twoFactorOn ? twoFactorDetail : undefined,
    },
  ];

  const [expanded, setExpanded] = useState<string[]>(["two-factor"]);

  const sessionsSection = (
    <Section
      title="Your sessions"
      description={`Signed in on ${sessions.length} devices`}
      size="sm"
      actions={
        narrow ? undefined : (
          <Button appearance="outline" mode="neutral" size="sm" onClick={signOutOthers}>
            Sign out other sessions
          </Button>
        )
      }
    >
      <div className="account-security-pattern__stack">
        {narrow ? (
          <Button appearance="outline" mode="neutral" size="lg" block onClick={signOutOthers}>
            Sign out other sessions
          </Button>
        ) : null}
        <Card flush>
          {loading ? (
            <div className="account-security-pattern__loading">
              <Skeleton layout="list" lines={3} label="Loading sessions" />
            </div>
          ) : (
            <ListView
              label="Your sessions"
              size="md"
              flush
              items={sessions.map((session) => ({
                id: session.id,
                icon: session.icon,
                primary: session.primary,
                secondary: session.secondary,
                // Narrow: a warning (not This device) moves to the row's note under the copy, so the name keeps its width.
                ...(narrow && !session.current && session.badge
                  ? { note: session.badge, noteTone: "warning" as const }
                  : { badge: session.badge, badgeTone: session.badgeTone }),
                primaryAction: session.current
                  ? undefined
                  : { id: "sign-out", label: "Sign out", actionLabel: `Sign out ${session.primary}` },
              }))}
              onAction={(sessionId) => {
                setSessions((list) => list.filter((session) => session.id !== sessionId));
                onSignOut?.(sessionId);
              }}
            />
          )}
        </Card>
      </div>
    </Section>
  );

  function signOutOthers() {
    setSessions((list) => list.filter((session) => session.current));
    onSignOutOthers?.();
  }

  const accountBody = (
    <>
      <form
        className="layout-content account-security-pattern__sheet"
        onSubmit={submitProfile}
        onKeyDown={saveShortcut}
        noValidate
      >
        {profileFields}
        <Divider />
        {loading ? (
          <div className="account-security-pattern__loading">
            <Skeleton lines={2} label="Loading protections" />
          </div>
        ) : (
          <Checkup
            on={twoFactorOn ? PROTECTIONS.on : PROTECTIONS.on - 1}
            total={PROTECTIONS.total}
            title={`${twoFactorOn ? PROTECTIONS.on : PROTECTIONS.on - 1} of ${PROTECTIONS.total} protections on`}
            next={PROTECTIONS.next}
          />
        )}
        <Card flush>
          {loading ? (
            <div className="account-security-pattern__loading">
              <Skeleton layout="list" lines={2} label="Loading protections" />
            </div>
          ) : (
            <ListView
              label="Protections"
              size="md"
              flush
              items={protections}
              expanded={expanded}
              onExpandedChange={setExpanded}
              onAction={(itemId) => {
                if (itemId === "password") setExpanded((list) => (list.includes("password") ? list : [...list, "password"]));
              }}
            />
          )}
        </Card>
        <Divider />
        {sessionsSection}
      </form>

      <SaveBar
        state={profileChanges.length > 0 ? "dirty" : "saved"}
        message={profileChanges.length > 0 ? unsaved(profileChanges.length) : undefined}
        changes={profileChanges.length > 0 ? [`${profileChanges.join(", ")} · ${ACCOUNT_COPY.saveNote}`] : []}
        onDiscard={() => {
          setProfile(savedProfile);
          onDiscardProfile?.();
        }}
        onSave={saveProfile}
      />

      <AlertDialog
        open={turnOffOpen}
        tone="danger"
        eyebrow="Account"
        title={TURN_OFF.title}
        description={TURN_OFF.description}
        consequences={TURN_OFF.consequences}
        cancelLabel="Keep it on"
        actionLabel="Turn off"
        actionVariant="danger"
        onCancel={() => {
          setTurnOffOpen(false);
          refocus(turnOffRef, "Turn off two-factor");
        }}
        onAction={() => {
          setTurnOffOpen(false);
          setTwoFactorOn(false);
          setExpanded((list) => list.filter((item) => item !== "two-factor"));
          onTurnOffTwoFactor?.();
        }}
      />
    </>
  );

  /* ---------- Security ---------- */

  const membersList = (
    <Card flush>
      {loading ? (
        <div className="account-security-pattern__loading">
          <Skeleton layout="list" lines={2} label="Loading members" />
        </div>
      ) : (
        <ListView
          label="Members without two-step"
          size="md"
          flush
          items={NOT_SET_UP.map((member) => ({
            id: member.id,
            name: member.name,
            initials: member.initials,
            primary: member.name,
            secondary: member.detail,
            ...(reminded.includes(member.id)
              ? { badge: "Reminded today", badgeTone: "neutral" as const }
              : { primaryAction: { id: "remind", label: "Remind", actionLabel: `Remind ${member.name}` } }),
          }))}
          onAction={(memberId) => {
            setReminded((list) => [...list, memberId]);
            onRemind?.(memberId);
          }}
        />
      )}
    </Card>
  );

  const sso = (
    <Card flush>
      <ListView
        label="Single sign-on"
        size="md"
        flush
        items={[
          {
            id: "okta",
            icon: ICONS.sso,
            primary: narrow ? SSO.short : SSO.provider,
            secondary: narrow ? SSO.domain : SSO.detail,
            badge: "Connected",
            badgeTone: "success",
            // Narrow keeps the provider's short name, domain and status only, so the row keeps its width.
            primaryAction: narrow ? undefined : { id: "edit", label: "Edit", actionLabel: "Edit single sign-on" },
          },
        ]}
        onAction={() => onEditSso?.()}
      />
    </Card>
  );

  const ruleRows = RULE_IDS.map((rule) => (
    // Top label: Field's start layout puts the hint under the Switch, so the label, Edited and hint stay on the left.
    <Field
      key={rule}
      label={RULES[rule].label}
      htmlFor={id(rule)}
      changed={rules[rule] !== savedRules[rule]}
      hint={narrow ? RULES[rule].short : RULES[rule].hint}
    >
      <Switch id={id(rule)} checked={rules[rule]} onChange={(on) => setRules((value) => ({ ...value, [rule]: on }))} />
    </Field>
  ));

  const saveRow = (
    <div className={`account-security-pattern__save-row${narrow ? " account-security-pattern__save-row--narrow" : ""}`}>
      <p className="account-security-pattern__status" role="status">
        {ruleChanges.length === 0 ? (
          "All changes saved"
        ) : (
          <>
            <span className="account-security-pattern__strong">{unsaved(ruleChanges.length)}</span>
            <span className="account-security-pattern__muted">
              {ruleChanges.map((rule) => `${RULES[rule].label} · ${RULES[rule].effect}`).join("; ")}
            </span>
          </>
        )}
      </p>
      <span className={`account-security-pattern__actions${narrow ? " account-security-pattern__actions--fill" : ""}`}>
        <Button
          appearance="ghost"
          mode="neutral"
          size={size}
          disabled={ruleChanges.length === 0}
          onClick={() => {
            setRules(savedRules);
            onCancelRules?.();
          }}
        >
          Cancel
        </Button>
        <Button
          size={size}
          disabled={ruleChanges.length === 0}
          onClick={() => {
            setSavedRules(rules);
            onSaveRules?.(rules);
          }}
        >
          Save sign-in rules
        </Button>
      </span>
    </div>
  );

  const securityBody = (
    <div className="layout-content account-security-pattern__sheet">
      {loading ? (
        <div className="account-security-pattern__loading">
          <Skeleton lines={2} label="Loading two-step checkup" />
        </div>
      ) : (
        <Checkup on={TWO_STEP.on} total={TWO_STEP.total} title={`${TWO_STEP.on} of ${TWO_STEP.total} members have two-step`} next={TWO_STEP.next} />
      )}
      {membersList}
      <Divider />
      <FieldSet legend={SECURITY_COPY.rulesLegend} description={SECURITY_COPY.rulesDescription}>
        {sso}
        {ruleRows}
        {saveRow}
      </FieldSet>
      <Divider />
      <Section title="Danger zone" description={DELETE_COPY.zoneDescription} size="sm">
        <div ref={deleteRef}>
          <Card>
            <div className={`account-security-pattern__danger${narrow ? " account-security-pattern__danger--narrow" : ""}`}>
              <span className="account-security-pattern__two-line">
                <span className="account-security-pattern__strong">{DELETE_COPY.title}</span>
                <span className="account-security-pattern__muted">{DELETE_COPY.description}</span>
              </span>
              <Button appearance="outline" mode="danger" size={narrow ? "lg" : "sm"} iconStart="Trash2" onClick={() => setDeleteOpen(true)}>
                Delete workspace
              </Button>
            </div>
          </Card>
        </div>
      </Section>

      <AlertDialog
        open={deleteOpen}
        tone="danger"
        eyebrow="Security"
        title={DELETE_COPY.confirmTitle}
        description={DELETE_COPY.confirmDescription}
        confirmText={WORKSPACE_NAME}
        cancelLabel="Cancel"
        actionLabel="Delete workspace"
        actionVariant="danger"
        onCancel={() => {
          setDeleteOpen(false);
          refocus(deleteRef, "Delete workspace");
        }}
        onAction={() => {
          setDeleteOpen(false);
          onDeleteWorkspace?.();
        }}
      />
    </div>
  );

  /* ---------- Page ---------- */

  const isAccount = current === "profile";
  const title = isAccount ? ACCOUNT_COPY.title : SECURITY_COPY.title;
  const scope = isAccount ? (
    <>
      <User aria-hidden="true" />
      {ACCOUNT_COPY.scope}
    </>
  ) : (
    <>
      <Users aria-hidden="true" />
      {narrow ? `Workspace setting · ${SECURITY_COPY.editors}` : `${SECURITY_COPY.scope} · ${SECURITY_COPY.editors}`}
    </>
  );

  const page = (
    <main
      className={`layout-canvas layout-canvas--sticky-header settings-pattern account-security-pattern${narrow ? " layout-shell--viewport settings-pattern--narrow" : ""}`}
      aria-label={`Settings: ${title}`}
    >
      <div className="layout-header">
        <PageHeader
          title={title}
          subtitle={scope}
          breadcrumbs={narrow ? [{ label: "Settings", onClick: () => goSection(null) }, { label: title }] : undefined}
          actions={headerActions}
        />
      </div>
      {isAccount ? accountBody : securityBody}
    </main>
  );

  return (
    <SettingsPattern section={current} onSectionChange={goSection} sectionHref={sectionHref} appHref={appHref} headerActions={headerActions}>
      {current === "profile" || current === "security" ? page : undefined}
    </SettingsPattern>
  );
}
