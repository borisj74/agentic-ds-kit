import type { PatternSlug } from "./playground-nav";
import type { ConfirmState, OnboardingStep } from "../packages/kit/patterns/OnboardingPattern";
import type { BillingState, SettingsSection, TeamState } from "../packages/kit/patterns/SettingsPattern";

/**
 * Pattern screens: the states each pattern page can show in its preview frame
 * (/frame/patterns/<slug>?view=<id>). Plain data, so the frame route (a Server Component)
 * and the client previews share it.
 */
export interface ScreenView {
  id: string;
  label: string;
}

/**
 * The Settings screens (Paper p-9-1, 4GQH-0): each section plus its states. `index` is the page
 * below --grid-breakpoint-md that Back to Settings opens; it is not in the state switch (the
 * preview's Mobile width shows it).
 */
export const SETTINGS_SCREENS: {
  id: string;
  label: string;
  /** null is the index page (narrow only). */
  section: SettingsSection | null;
  billing?: BillingState;
  team?: TeamState;
  invite?: boolean;
  twoFactor?: boolean;
}[] = [
  { id: "general", label: "General", section: "general" },
  { id: "billing", label: "Billing", section: "billing" },
  { id: "billing-overdue", label: "Billing · overdue", section: "billing", billing: "overdue" },
  { id: "billing-loading", label: "Billing · loading", section: "billing", billing: "loading" },
  { id: "billing-error", label: "Billing · error", section: "billing", billing: "error" },
  { id: "team", label: "Team", section: "team" },
  { id: "team-invite", label: "Team · invite", section: "team", invite: true },
  { id: "team-empty", label: "Team · empty", section: "team", team: "empty" },
  { id: "integrations", label: "Integrations", section: "integrations" },
  { id: "security", label: "Security", section: "security" },
  { id: "profile", label: "Profile", section: "profile" },
  { id: "notifications", label: "Notifications", section: "notifications" },
  { id: "sign-in", label: "Sign-in", section: "sign-in" },
  { id: "sign-in-2fa-off", label: "Sign-in · 2FA off", section: "sign-in", twoFactor: false },
  { id: "index", label: "Settings index", section: null, twoFactor: false },
];

/** The Onboarding screens (Paper p-9-1, 4H05-0): each step, plus Review's error and submitting states. */
export const ONBOARDING_SCREENS: { id: string; label: string; step: OnboardingStep; confirm?: ConfirmState }[] = [
  { id: "business", label: "Business", step: "business" },
  { id: "plan", label: "Plan", step: "plan" },
  { id: "billing", label: "Billing", step: "billing" },
  { id: "review", label: "Review", step: "review" },
  { id: "review-error", label: "Review error", step: "review", confirm: "error" },
  { id: "review-submitting", label: "Submitting", step: "review", confirm: "submitting" },
];

/** The Settings states shown as toolbar tabs (in SETTINGS_SCREENS order); the other SETTINGS_SCREENS open by link or the nav. */
export const SETTINGS_TABS = ["general", "billing-overdue", "billing-error", "team-invite", "sign-in-2fa-off"] as const;

/** Pattern pages shown as a full screen in a frame. Layouts is a page of its own. */
export type ScreenSlug = Exclude<PatternSlug, "layouts">;

/** Each screen's states; the first is the default. One entry: no state switch. Width is the preview's Desktop / Mobile switch, not a state. */
export const PATTERN_VIEWS: Record<ScreenSlug, ScreenView[]> = {
  dashboard: [
    { id: "overview", label: "Overview" },
    { id: "compare", label: "Compare" },
    { id: "metric", label: "Metric" },
    { id: "chat", label: "Chat" },
    { id: "empty", label: "Empty" },
    { id: "loading", label: "Loading" },
  ],
  "settings-form": [{ id: "default", label: "Settings form" }],
  "list-detail": [
    { id: "default", label: "INV-1842 open" },
    { id: "none", label: "Nothing open" },
  ],
  "empty-first-run": [
    { id: "default", label: "First run" },
  ],
  "sign-in": [
    { id: "sign-in", label: "Sign in" },
    { id: "remembered", label: "Remembered" },
    { id: "error", label: "Error" },
    { id: "code", label: "Code" },
    { id: "sign-up", label: "Sign up" },
  ],
  "app-shell": [
    { id: "inset", label: "Inset" },
    { id: "flat", label: "Flat" },
    { id: "collapsed", label: "Collapsed" },
    { id: "panel", label: "Panel" },
    { id: "drawer", label: "Drawer" },
    { id: "custom", label: "Custom" },
    { id: "built-nav", label: "No header" },
  ],
  "billing-schedule": [
    { id: "history", label: "Schedule" },
    { id: "next", label: "Next" },
    { id: "failed", label: "Failed" },
    { id: "summary", label: "Summary" },
    { id: "empty", label: "Empty" },
    { id: "loading", label: "Loading" },
    { id: "error", label: "Error" },
  ],
  integrations: [
    { id: "default", label: "Default" },
    { id: "connecting", label: "Connect preview" },
    { id: "configure", label: "Configure" },
    { id: "connected", label: "All connected" },
    { id: "empty", label: "Empty search" },
    { id: "loading", label: "Loading" },
  ],
  "integration-settings": [
    { id: "connected", label: "Connected" },
    { id: "syncing", label: "Syncing" },
    { id: "error", label: "Error" },
    { id: "needsReauth", label: "Reauth" },
    { id: "disconnected", label: "Not connected" },
  ],
  // Five states in the toolbar; every SETTINGS_SCREENS id still opens by link, and the nav switches sections.
  settings: SETTINGS_SCREENS.filter(({ id }) => (SETTINGS_TABS as readonly string[]).includes(id)).map(({ id, label }) => ({ id, label })),
  "team-members": [
    { id: "default", label: "By role" }, // Tomás Reyes selected
    { id: "just-you", label: "Just you" },
    { id: "invite", label: "Invite" },
    { id: "remove-confirm", label: "Remove" },
    { id: "loading", label: "Loading" },
  ],
  "account-security": [
    { id: "account", label: "Account" }, // Profile current, two-factor open, name edited
    { id: "security", label: "Security" },
    { id: "turn-off-confirm", label: "Turn off" },
    { id: "loading", label: "Loading" },
  ],
  "notification-settings": [
    { id: "default", label: "Slack paused" }, // dirty: Plan ready for review by email, Quiet hours
    { id: "slack-connected", label: "Slack connected" },
    { id: "loading", label: "Loading" },
  ],
  onboarding: ONBOARDING_SCREENS.map(({ id, label }) => ({ id, label })),
  "insight-stack": [
    { id: "specimens", label: "All" }, // Ranked, loading and all clear
    { id: "ranked", label: "Ranked" }, // each at sm, md and lg
    { id: "loading", label: "Loading" },
    { id: "all-clear", label: "All clear" },
  ],
  "run-detail": [
    { id: "failed", label: "Failed" },
    { id: "running", label: "Running" },
    { id: "done", label: "Done" },
  ],
  "assistant-start": [
    { id: "default", label: "Ready" },
    { id: "loading", label: "Loading" },
    { id: "reconnect-error", label: "Error" },
  ],
  "agent-activity": [
    { id: "default", label: "Steps" }, // Steps with Undo
    { id: "empty", label: "Empty" }, // Empty with a filter on
    { id: "error", label: "Error" }, // Couldn't load
    { id: "undone", label: "After Undo" },
  ],
  "agent-permissions": [
    { id: "default", label: "Waiting" },
    { id: "edit-drawer", label: "Edit" },
    { id: "granted", label: "Granted" },
    { id: "denied", label: "Denied" },
    { id: "error", label: "Error" },
  ],
};

export function isScreenSlug(slug: string): slug is ScreenSlug {
  return Object.prototype.hasOwnProperty.call(PATTERN_VIEWS, slug);
}

/**
 * Every state id a pattern's preview opens (?state= on the page, ?view= on the frame). Usually
 * its tabs; Settings opens all its screens, though only SETTINGS_TABS show as tabs.
 */
export function patternViewIds(slug: ScreenSlug): string[] {
  if (slug === "settings") return SETTINGS_SCREENS.map((item) => item.id);
  return PATTERN_VIEWS[slug].map((item) => item.id);
}

/** One line per pattern page: the index card description and the page lead. */
export const PATTERN_BLURBS: Record<PatternSlug, string> = {
  dashboard: "Billing home: four KPIs that drive the revenue chart, Needs attention, overdue invoices, a Revenue tab of analysis charts, and an Ask panel.",
  "settings-form": "Company billing details in grouped fields, with a sticky save bar.",
  "list-detail": "A list of invoices beside the one you opened.",
  "empty-first-run": "A new billing workspace with no invoices: one Create invoice, opt-in sample data and a one-line setup status.",
  "sign-in": "Centered sign-in card: continue as the remembered account, provider logos, email and password, then a one-time code step.",
  "app-shell": "Side nav with a workspace switcher, quick actions and a Notifications panel around the page, inset or flat, with a narrow drawer.",
  layouts: "Top bar and side nav, composed from kit components.",
  "billing-schedule": "Deprecated: use the BillingSchedule component, which will replace this pattern in the next minor release. Next charge, a failed-payment notice, and every charge with its status.",
  integrations: "Connected apps first, with Reconnect and a Configure panel per app, then a catalogue to add one, with Connect and permissions.",
  "integration-settings": "One integration's status and last sync, the sync error with Retry, sync settings, and Disconnect kept away from Save.",
  settings: "A settings nav in two groups (Workspace, You) beside each section, with a scope line under the title; an index page of two lists at 390.",
  "account-security": "Account and Security inside Settings: your profile, a checkup of your protections, two-factor with recovery codes, your sessions, and the workspace's sign-in rules.",
  "notification-settings": "Notifications inside Settings: what needs you and what's an update, each by app, email and Slack, the email digest, and quiet hours.",
  "team-members": "Team inside Settings: seats left, everyone grouped by role with what each role can do, invites with who sent them, Move to role and Remove.",
  onboarding: "Four setup steps (business, plan, billing, review) with progress, a validation error and a creating state.",
  "insight-stack": "Deprecated: stack kit InsightCards in an ordered list; this pattern will be removed in the next minor release. A ranked AI summary card: findings with a change and a Why? panel, a loading state and an all-clear state.",
  "assistant-start": "An assistant's start page: a greeting with the key figures, prompts that send, and the connected apps answers come from.",
  "agent-permissions": "What each agent may do on its own: a waiting request to Grant or Deny, a table of actions and levels with Edit, a switch to stop all agents, and the default for new actions.",
  "run-detail": "Deprecated: use the RunDetail block, which will replace this pattern in the next minor release. One agent run: a status bar with time and cost, the step trail and trace, and every tool call with Retry on the failed one.",
  "agent-activity": "Deprecated: use the ActivityFeed block with variant=\"agent\", which will replace this pattern in the next minor release. What your agents did, by day: filters, Undo before its deadline, and Undone and Final steps.",
};

/** Each screen pattern's add command. Docs slugs are the pattern ids. */
export const PATTERN_ADD: Record<ScreenSlug, string> = {
  dashboard: "npx agentic-ds-kit add dashboard",
  "settings-form": "npx agentic-ds-kit add settings-form",
  "list-detail": "npx agentic-ds-kit add list-detail",
  "empty-first-run": "npx agentic-ds-kit add empty-first-run",
  "sign-in": "npx agentic-ds-kit add sign-in",
  "app-shell": "npx agentic-ds-kit add app-shell",
  "billing-schedule": "npx agentic-ds-kit add billing-schedule",
  integrations: "npx agentic-ds-kit add integrations",
  "integration-settings": "npx agentic-ds-kit add integration-settings",
  settings: "npx agentic-ds-kit add settings",
  "team-members": "npx agentic-ds-kit add team-members",
  "account-security": "npx agentic-ds-kit add account-security",
  "notification-settings": "npx agentic-ds-kit add notification-settings",
  onboarding: "npx agentic-ds-kit add onboarding",
  "insight-stack": "npx agentic-ds-kit add insight-stack",
  "run-detail": "npx agentic-ds-kit add run-detail",
  "assistant-start": "npx agentic-ds-kit add assistant-start",
  "agent-activity": "npx agentic-ds-kit add agent-activity",
  "agent-permissions": "npx agentic-ds-kit add agent-permissions",
};
