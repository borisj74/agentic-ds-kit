### Added

- **CitedAnswer: web search trail.** New optional `trail` prop (`{ status: "searching" | "reading" | "done", queries, read }`) shows how the answer was found above it: one step per query, then the pages read, each a real link with its site icon. While it runs the trail is open, the running step shimmers and is announced once per step (aria-live polite), new steps, pages and site icons rise in, and a finished step draws its check. When it turns done it folds to one summary pill ("Searched 3 queries · Read 8 sources") that opens it again. A trail that is already done on first render, and prefers-reduced-motion, show without motion. Left out, CitedAnswer is unchanged.
- **AgentTrail `header` prop.** Default `true`. `header={false}` hides the title and the counter, for a trail under a heading of its own; the section is then named by `aria-label={title}`.
- **KitLabels `webSearchSummary(queries, sources)`:** "Searched 3 queries · Read 8 sources", singular for 1.

### Changed

- **CitedAnswer sources toggle is a quiet text row.** No border or fill at rest, a hover fill and the focus ring, flush with the answer text; site icons, count and chevron sit in one row, 8px apart. With a `trail` the toggle is left out, since the summary line already counts the sources; citation marks still open the list.
- **CitedAnswer source marks are neutral letter circles.** The toggle shows one small circle per site with the site's first letter, the same subtle fill and muted letter for all, 2px apart with no overlap, ring or hover fan. Past four sites a lighter "+N" circle with a surface ring counts the rest. The marks no longer show `favicon`; it stays in the citation hover card and the trail's page rows.

### Fixed

- **AgentTrail running word size.** The shimmering "Running" status word now keeps the row's caption size instead of growing to ShimmerText's body size.
