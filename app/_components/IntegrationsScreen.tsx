"use client";

import type { SideNavItemData } from "agentic-ds-kit";
import { AppShellPattern } from "../../packages/kit/patterns/AppShellPattern";
import type { AppShellNav, AppShellPatternProps } from "../../packages/kit/patterns/AppShellPattern";
import { IntegrationsPattern, type IntegrationLogos } from "../../packages/kit/patterns/IntegrationsPattern";
import {
  Auth0Logo,
  DiscordLogo,
  GmailLogo,
  GoogleSheetsLogo,
  MicrosoftTeamsLogo,
  NotionLogo,
  PayPalLogo,
  SalesforceLogo,
  ShopifyLogo,
  SlackLogo,
  StripeLogo,
  TwilioLogo,
} from "../components/logos";
import { northwindShell } from "./northwindShell";

/** Demo marks from SVGL, by catalogue id. The kit bundles no brand logos. */
const INTEGRATION_LOGOS: IntegrationLogos = {
  slack: <SlackLogo />,
  stripe: <StripeLogo />,
  shopify: <ShopifyLogo />,
  paypal: <PayPalLogo />,
  salesforce: <SalesforceLogo />,
  twilio: <TwilioLogo />,
  teams: <MicrosoftTeamsLogo />,
  gmail: <GmailLogo />,
  auth0: <Auth0Logo />,
  sheets: <GoogleSheetsLogo />,
  notion: <NotionLogo />,
  discord: <DiscordLogo />,
};

const INTEGRATIONS_ROW: SideNavItemData = { id: "integrations", label: "Integrations", icon: "Plug", active: true };

/**
 * The Northwind shell with the nav open and an Integrations row (current) before Settings. Built from
 * northwindShell, which the dashboard and the other previews keep as it is.
 */
function integrationsShell(): Omit<AppShellPatternProps, "children"> {
  const shell = northwindShell("settings");
  const nav = shell.nav as AppShellNav;
  const items = (nav.items ?? []).flatMap((item) =>
    item.id === "settings" ? [INTEGRATIONS_ROW, { ...item, active: false }] : [item],
  );
  return { ...shell, defaultCollapsed: false, nav: { ...nav, items } };
}

/**
 * integrations as a full screen in the Northwind shell, Integrations current. `view` picks the state: the
 * PayPal Connect preview, Stripe's Configure panel, every app connected, empty search or loading.
 */
export function IntegrationsScreen({ view = "default" }: { view?: string }) {
  return (
    <AppShellPattern {...integrationsShell()}>
      <IntegrationsPattern
        key={view}
        chrome={false}
        logos={INTEGRATION_LOGOS}
        attention={view !== "connected"}
        loading={view === "loading"}
        defaultQuery={view === "empty" ? "quickbok invoices" : ""}
        defaultConnectId={view === "connecting" ? "paypal" : undefined}
        defaultConfigureId={view === "configure" ? "stripe" : undefined}
      />
    </AppShellPattern>
  );
}
