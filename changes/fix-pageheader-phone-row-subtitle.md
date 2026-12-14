### Fixed

- **PageHeader keeps Menu and ⋯ in the title row on phones.** Below 40rem, icon-only buttons (kit IconButton, such as a Menu button) and the ⋯ more-actions menu now stay on the right of the title, lined up with its first line, instead of dropping to a row of their own. A long title wraps beside them. Labelled Buttons and fields still move under the title, and a single Button with nothing else still stays beside it.
- **PageHeader subtitle is 14/20, as the contract says.** It rendered at 16/24; it now uses `--type-size-body-sm` and `--type-line-body-sm`.
