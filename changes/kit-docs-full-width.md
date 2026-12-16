### Changed

- **Docs: the site fills the window up to 1728px and centres above that.** The page frame now stops at 108rem (1728px, a docs-only value) instead of 90rem (`--layout-container-xl`), so a 16-inch laptop has no side gutters and larger monitors keep the frame centred. Page content no longer stops at 80rem (`--layout-container-lg`), and pattern pages, Layouts included, drop their 90rem article cap, so content fills the panel up to the frame. Page padding, leads and body copy (`--grid-width-sm`) are unchanged, and so is the layout below 64rem.
