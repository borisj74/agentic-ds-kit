### Added

- **SettingsPattern `children` slot.** Opt-in: pass your own page and it renders in place of the section page, with the settings nav still marking `section` (for example a Billing details form under Billing). Bring your own `<main>`. Without it, nothing changes.
- **SettingsFormPattern `headerActions`.** Page actions such as Ask on the PageHeader title row. Clicking one with unsaved changes no longer asks to leave; links and the breadcrumb Back still do.

### Changed

- **Settings form example: legend on top, no Card, and a live invoice preview.** The groups are legend-top FieldSets in one column split by Dividers, beside a sticky "On your next invoice" preview that reprints the issuer block as you type, marks changed values and names them in a note under it. After a failed Save it shows what stops the invoice printing. On a phone the preview folds under the form. The "Settings" eyebrow is gone; the subtitle is a scope line with an icon. The SaveBar names the fields to fix in the error state and drops "last saved" on a phone. The playground screen renders it inside the Settings shell with Billing current.

### Fixed

- **Select shows its chosen value in full-strength text.** A set value read as muted, like a placeholder; it now uses the body text colour. An unset Select still shows its placeholder muted.
