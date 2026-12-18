### Added

- **run-detail pattern takes `topBar`.** Default `true` keeps its own AppHeader and the Back bar below 640. Set `topBar={false}` inside an app shell (e.g. AppShellPattern): the page renders only its `<main>`, and below 640 the PageHeader keeps the Runs breadcrumb and Ask.

### Changed

- **Settings pattern shows the Agentix logo as the workspace mark.** The "N" letter tile is gone from the settings SideNav (settings, settings-form, team-members, notification-settings, account-security). The blue Agentix mark sits bare on the rail (`markSurface="none"`). `WORKSPACE.mark` is removed from the demo data.
