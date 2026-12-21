### Changed

- **The nistha.dev home page loads much faster on phones, and looks and behaves the same.** The hero headline now paints on first paint: its entrance is CSS only (TextReveal), with no script holding it hidden until GSAP loads. The strip of live parts now loads only the twelve parts it shows, not every gallery preview, and its tiles share one preview theme, so the page carries that theme's CSS once instead of once per tile. On `/`: HTML 783 KB → 310 KB, stylesheets 63 → 37, inline `<style>` blocks 28 → 5, JavaScript 3.07 MB → 1.64 MB.
