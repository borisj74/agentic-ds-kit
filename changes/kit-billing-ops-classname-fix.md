### Changed

- **BillingOpsCommandCenterScreen no longer puts a class on its PageHeader.** The PageHeader now sits in a screen-owned wrapper `div`, so the screen follows the "never override a kit root with className" rule. It looks and behaves the same at every width and in both themes. Only the DOM changed: if your app CSS selects `.layout-header > header` inside this screen, target the wrapper's child instead.
