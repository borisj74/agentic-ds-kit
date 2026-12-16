"use client";

import { useState, useSyncExternalStore } from "react";
import { ONBOARDING_SCREENS, SETTINGS_SCREENS } from "@/lib/pattern-screens";
import { OnboardingPattern } from "../../packages/kit/patterns/OnboardingPattern";
import { Button } from "agentic-ds-kit";
import { SettingsPattern, type SettingsSection } from "../../packages/kit/patterns/SettingsPattern";
import { AgentixLogo, PayPalLogo, SalesforceLogo, ShopifyLogo, SlackLogo, StripeLogo, TwilioLogo } from "../components/logos";

/** Example marks for the Integrations rows: svgl logos saved in the docs app (the kit bundles none). */
const INTEGRATION_LOGOS = {
  stripe: <StripeLogo />,
  slack: <SlackLogo />,
  shopify: <ShopifyLogo />,
  paypal: <PayPalLogo />,
  salesforce: <SalesforceLogo />,
  twilio: <TwilioLogo />,
};

/* Below --grid-breakpoint-md the settings pattern goes narrow; Ask grows to lg (40) with it. */
function narrowQuery(): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue("--grid-breakpoint-md").trim();
  return `(width < ${value || "64rem"})`;
}

function subscribeNarrow(onChange: () => void) {
  const query = window.matchMedia(narrowQuery());
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/**
 * The settings pattern as a full screen: it renders its own settings SideNav and inset panel when
 * wide, and the index page below --grid-breakpoint-md. `view` is one of the screens (section +
 * state); the nav also switches sections.
 */
export function SettingsScreen({ view }: { view?: string }) {
  const [screenId, setScreenId] = useState(SETTINGS_SCREENS.some((item) => item.id === view) ? view! : "general");
  const screen = SETTINGS_SCREENS.find((item) => item.id === screenId) ?? SETTINGS_SCREENS[0];
  const narrow = useSyncExternalStore(subscribeNarrow, () => window.matchMedia(narrowQuery()).matches, () => false);

  function pickSection(section: SettingsSection | null) {
    setScreenId(section === null ? "index" : (SETTINGS_SCREENS.find((item) => item.section === section)?.id ?? "general"));
  }

  return (
    <SettingsPattern
      headerActions={
        <Button appearance="outline" mode="neutral" size={narrow ? "lg" : "sm"} iconStart="MessageCircle">
          Ask
        </Button>
      }
      appHref="#"
      section={screen.section}
      onSectionChange={pickSection}
      billing={screen.billing ?? "ready"}
      team={screen.team ?? "ready"}
      inviteOpen={screen.invite ?? false}
      onInviteOpenChange={(open) => setScreenId(open ? "team-invite" : "team")}
      twoFactor={screen.twoFactor ?? true}
      integrationLogos={INTEGRATION_LOGOS}
    />
  );
}


/**
 * The onboarding pattern as a full screen, branded Agentix like the sign-in demo. `view` is one of Paper's screens; the pattern's own
 * buttons also move between steps (creating the account waits a moment).
 */
export function OnboardingScreen({ view }: { view?: string }) {
  const [screenId, setScreenId] = useState(ONBOARDING_SCREENS.some((item) => item.id === view) ? view! : "business");
  const screen = ONBOARDING_SCREENS.find((item) => item.id === screenId) ?? ONBOARDING_SCREENS[0];

  return (
    <OnboardingPattern
      step={screen.step}
      onStepChange={(step) => setScreenId(step)}
      confirmState={screen.confirm}
      onConfirm={() => new Promise((resolve) => setTimeout(resolve, 1200))}
      productName="Agentix"
      logo={<AgentixLogo />}
    />
  );
}
