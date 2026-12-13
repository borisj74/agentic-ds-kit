import type { PatternSlug } from "./playground-nav";
import appShell from "../packages/kit/contracts/patterns/app-shell.json";
import billingSchedule from "../packages/kit/contracts/patterns/billing-schedule.json";
import dashboard from "../packages/kit/contracts/patterns/dashboard.json";
import emptyFirstRun from "../packages/kit/contracts/patterns/empty-first-run.json";
import insightStack from "../packages/kit/contracts/patterns/insight-stack.json";
import assistantStart from "../packages/kit/contracts/patterns/assistant-start.json";
import runDetail from "../packages/kit/contracts/patterns/run-detail.json";
import agentActivity from "../packages/kit/contracts/patterns/agent-activity.json";
import agentPermissions from "../packages/kit/contracts/patterns/agent-permissions.json";
import integrations from "../packages/kit/contracts/patterns/integrations.json";
import integrationSettings from "../packages/kit/contracts/patterns/integration-settings.json";
import listDetail from "../packages/kit/contracts/patterns/list-detail.json";
import onboarding from "../packages/kit/contracts/patterns/onboarding.json";
import settings from "../packages/kit/contracts/patterns/settings.json";
import settingsForm from "../packages/kit/contracts/patterns/settings-form.json";
import signIn from "../packages/kit/contracts/patterns/sign-in.json";
import teamMembers from "../packages/kit/contracts/patterns/team-members.json";
import accountSecurity from "../packages/kit/contracts/patterns/account-security.json";
import notificationSettings from "../packages/kit/contracts/patterns/notification-settings.json";

/** The pattern contract fields the docs read (packages/kit/contracts/patterns/<id>.json). */
export interface PatternContract {
  id: string;
  status?: string;
  add: string;
  import?: string;
  intent?: string;
  copyNote?: string;
  requires?: string[];
  contains?: string[];
  doNotUseWhen?: string[];
  must?: string[];
  defaults?: string[];
  snippet?: string;
}

/** Docs slug → pattern contract. Slugs are the pattern ids. */
export const PATTERN_CONTRACTS: Record<Exclude<PatternSlug, "layouts">, PatternContract> = {
  dashboard,
  "settings-form": settingsForm,
  "list-detail": listDetail,
  "empty-first-run": emptyFirstRun,
  "sign-in": signIn,
  "app-shell": appShell,
  "billing-schedule": billingSchedule,
  integrations,
  "integration-settings": integrationSettings,
  settings,
  "team-members": teamMembers,
  "account-security": accountSecurity,
  "notification-settings": notificationSettings,
  onboarding,
  "insight-stack": insightStack,
  "run-detail": runDetail,
  "assistant-start": assistantStart,
  "agent-activity": agentActivity,
  "agent-permissions": agentPermissions,
};

/** True for a pattern whose contract is deprecated: its page and index card show a Deprecated badge. */
export function isDeprecatedPattern(slug: PatternSlug): boolean {
  return slug !== "layouts" && PATTERN_CONTRACTS[slug].status === "deprecated";
}
