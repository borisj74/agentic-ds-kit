"use client";

import { PATTERN_VIEWS, patternViewIds, type ScreenSlug } from "@/lib/pattern-screens";
import { AgentActivityScreen } from "./AgentActivityScreen";
import { AgentPermissionsScreen } from "./AgentPermissionsScreen";
import { AppShellScreen } from "./AppShellDemo";
import { AssistantStartScreen } from "./AssistantStartScreen";
import { DashboardScreen, EmptyFirstRunScreen, ListDetailScreen, SettingsFormScreen } from "./DashboardDemo";
import { InsightStackScreen } from "./InsightStackDemo";
import { IntegrationsScreen } from "./IntegrationsScreen";
import { RunDetailScreen } from "./RunDetailScreen";
import { BillingScheduleScreen, IntegrationSettingsScreen } from "./SaasPatternDemo";
import { OnboardingScreen, SettingsScreen } from "./ScreensPatternDemo";
import { SignInScreen } from "./SignInDemo";
import { TeamMembersScreen } from "./TeamMembersScreen";
import { AccountSecurityScreen } from "./AccountSecurityScreen";
import { NotificationSettingsScreen } from "./NotificationSettingsScreen";

/** One pattern screen, full size. The frame route renders it alone, so it fills the viewport. */
export function PatternScreen({ slug, view }: { slug: ScreenSlug; view?: string }) {
  const views = PATTERN_VIEWS[slug];
  const current = view && patternViewIds(slug).includes(view) ? view : views[0].id;
  switch (slug) {
    case "dashboard":
      return <DashboardScreen view={current} />;
    case "list-detail":
      return <ListDetailScreen view={current} />;
    case "settings-form":
      return <SettingsFormScreen />;
    case "empty-first-run":
      return <EmptyFirstRunScreen />;
    case "sign-in":
      return <SignInScreen view={current} />;
    case "app-shell":
      return <AppShellScreen view={current} />;
    case "billing-schedule":
      return <BillingScheduleScreen view={current} />;
    case "integrations":
      return <IntegrationsScreen view={current} />;
    case "integration-settings":
      return <IntegrationSettingsScreen view={current} />;
    case "settings":
      return <SettingsScreen view={current} />;
    case "team-members":
      return <TeamMembersScreen view={current} />;
    case "account-security":
      return <AccountSecurityScreen view={current} />;
    case "notification-settings":
      return <NotificationSettingsScreen view={current} />;
    case "onboarding":
      return <OnboardingScreen view={current} />;
    case "insight-stack":
      return <InsightStackScreen view={current} />;
    case "run-detail":
      return <RunDetailScreen view={current} />;
    case "assistant-start":
      return <AssistantStartScreen view={current} />;
    case "agent-activity":
      return <AgentActivityScreen view={current} />;
    case "agent-permissions":
      return <AgentPermissionsScreen view={current} />;
  }
}
