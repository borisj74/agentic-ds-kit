### Added

- **CitedAnswer: web search trail.** New optional `trail` prop (`{ status: "searching" | "reading" | "done", queries, read }`) shows how the answer was found above it: one step per query, then the pages read, each a real link with its site icon. While it runs the trail is open, the running step shimmers and is announced once per step (aria-live polite), new steps, pages and site icons rise in, and a finished step draws its check. When it turns done it folds to one summary pill ("Searched 3 queries · Read 8 sources") that opens it again. A trail that is already done on first render, and prefers-reduced-motion, show without motion. Left out, CitedAnswer is unchanged.
- **AgentTrail `header` prop.** Default `true`. `header={false}` hides the title and the counter, for a trail under a heading of its own; the section is then named by `aria-label={title}`.
- **KitLabels `webSearchSummary(queries, sources)`:** "Searched 3 queries · Read 8 sources", singular for 1.

### Fixed

- **AgentTrail running word size.** The shimmering "Running" status word now keeps the row's caption size instead of growing to ShimmerText's body size.
