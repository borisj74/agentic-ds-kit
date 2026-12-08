### Deprecated

- **The run-detail pattern is deprecated; use the RunDetail block.** `<RunDetail calls="all" trace={spans} />` inside your page's `<main>` gives the same run page.
- **The agent-activity pattern is deprecated; use the ActivityFeed block.** Use `<ActivityFeed variant="agent" />` inside your page's `<main>`.
- **The insight-stack pattern is deprecated; stack InsightCards.** Put kit InsightCards in an ordered list, most important first.
- These three patterns will be removed in the next minor release. Until then `npx agentic-ds-kit add <id>` still copies them and says what replaces them. `add --list`, `list_patterns`, llms.txt and the README pattern count leave them out. Their docs pages show a Deprecated badge, and a copied pattern warns once in the console outside production.
- The billing-schedule pattern is not deprecated yet. The settings pattern builds on its summary mode, so it stays until the BillingSchedule component has one.
