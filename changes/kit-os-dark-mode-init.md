### Added

- **New apps from `init` follow the OS dark setting.** `app/layout.tsx` sets `data-theme="dark"` before the first paint when the OS prefers dark, so there is no light flash, and scrollbars and native controls match. A `data-theme` you set on `<html>` always wins. Existing apps and `tokens.css` are unchanged; "Theme the kit" in `docs/getting-started.md` shows how to add it, and what a strict Content Security Policy needs.
