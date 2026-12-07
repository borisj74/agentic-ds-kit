### Changed

- **The blocks overview is grouped by job.** `/blocks` lists blocks under Watch, Decide, Debug, Ship, Business, Productivity and Marketing instead of one A–Z grid.

### Deprecated

- **Plans is deprecated; use PricingPlans.** Give it your own heading, and a kit Accordion if you need questions beside it. Plans now warns once in the console outside production, and will be removed in the next minor release.

### Removed

- **LiveSession is removed.** It was deprecated in 0.31.0. Use RunDetail with `messages` and `onSend` for the Ask panel, and AgentOverview for who is working and what needs you. `/blocks/live-session` redirects to `/blocks/run-detail`.
- **AppDirectory is removed.** It was deprecated in 0.31.0. Use `<IntegrationPicker connectFlow="detail" showConnected />`. `/blocks/app-directory` redirects to `/components/integrationpicker`.

### Fixed

- **Block pages link "Built from" blocks to their block page.** ActivityFeed in AgentOverview and AnomalyDetail now opens `/blocks/activity-feed` and is spelled ActivityFeed; LogoStrip says why it is built from no other kit component.
