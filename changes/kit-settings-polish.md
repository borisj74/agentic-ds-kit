### Changed

- **Settings pattern: Integrations is a connected-apps list with in-place detail.** It lists connected apps in one ListView, each with its own logo tile, and opens a row's sync settings in place under it (Stripe opens by default, with its own save row). Slack shows Reconnect needed with a Reconnect action, and Add an app offers PayPal, Salesforce and Twilio as tiles (a list on small screens). Pass app marks through the new `integrationLogos` prop; a missing one shows a Plug icon. The pattern no longer embeds the integration-settings example, so `add settings` copies only the settings pattern.
- **Settings pattern: frame polish.** The workspace plan line in the settings nav is set in sans, and page-level actions such as Ask stay on the title row below `--grid-breakpoint-md` unless the section has its own primary.

### Fixed

- **ListView: flush rows stay inside a flush Card's rounded corners.** The first and last rows take the card's inner radius where the list meets the card's edge, so the hover wash, the gliding highlight and an open row's tint no longer square off past the corners.
