### Fixed

- **`init --template app-shell` and `--template insight-stack` pass `next build`.** The generated `app/page.tsx` left out required props, so type checking failed. The app-shell page now starts with a nav and a `<main>` for your content, and the insight-stack page with a title and the demo findings.
