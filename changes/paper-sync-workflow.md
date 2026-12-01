### Added

- **Paper mirror for the kit's tokens.** `design-files.json` holds the Paper file ids. `npm run sync:paper-tokens` writes the semantic tokens (type included, dark values as `--dark-*`) into the Paper design system file. `npm run check:paper-tokens` reports drift by name and value, plus a Type specimen board check; its `--offline` mode runs in `npm test`. Two repo skills, `sync-tokens` and `paper-design`, cover syncing, exploring and promoting screens.
