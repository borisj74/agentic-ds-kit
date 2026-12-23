### Fixed

- **New apps from `init` no longer overflow sideways.** `init` now writes `app/globals.css` with a small CSS reset (`box-sizing: border-box` on everything, no `body` margin) and imports it in `app/layout.tsx`. Before, screens such as `dashboard`, `settings` and `team-members` were cut off on the right. Existing apps and `layout.css` are unchanged: if yours has no reset, add those two rules to its global CSS.
