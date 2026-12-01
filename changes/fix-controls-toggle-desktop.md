### Fixed

- **Docs: the Controls toggle no longer shows on desktop component pages.** On production builds, pages with a Controls side panel (ExperimentCard, Button, Select and about 100 more) also showed the small-screen sliders button under Preview / Variants / Code / Contract, on top of the theme label. The button now shows only at 860px and below, where the side panel folds into a bottom Drawer, and it no longer depends on the order in which CSS files load.
