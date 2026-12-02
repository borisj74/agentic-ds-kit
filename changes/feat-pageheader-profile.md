### Added

- **PageHeader can head a profile or company page.** `avatar={{ name, src?, initials?, shape? }}` puts a kit Avatar (always size xl) beside the title, square for an organisation. When its name matches the title it is hidden from screen readers, since the h1 already says it. `cover` takes a decorative image or backdrop above the title row: PageHeader hides it from screen readers, gives it a fixed height (shorter on narrow screens) and rounded corners, and overlaps the avatar onto its bottom edge with a page-coloured ring. With neither prop, PageHeader renders exactly as before.
