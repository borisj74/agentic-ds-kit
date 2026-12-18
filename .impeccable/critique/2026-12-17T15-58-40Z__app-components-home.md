---
target: Nistha landing page
total_score: 22
max_score: 32
na_heuristics: 7,10
p0_count: 0
p1_count: 2
target_identity: "file:/Users/bojo74/Projects/agentic-ds-kit/app/_components/home"
timestamp: 2026-12-17T15-58-40Z
slug: app-components-home
---
Method: dual-agent (A: design review · B: detector + browser)

## Design Health Score
| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of system status | 3 | Product view idles ~3s on ghost before building |
| 2 | Match system / real world | 3 | "contract", "over MCP", "Contract fit" unexplained in place |
| 3 | User control and freedom | 3 | Tab switch always restarts the build |
| 4 | Consistency and standards | 2 | Role tabs far from their copy; Components-tab captions misaligned 16px; theme studio link never renders |
| 5 | Error prevention | 3 | Little applies |
| 6 | Recognition rather than recall | 3 | Truncated card descriptions on Screens/Patterns |
| 7 | Flexibility and efficiency | n/a | Persuade surface |
| 8 | Aesthetic and minimalist design | 2 | Flat identical centred section heads; dead band at fold |
| 9 | Error recovery | 3 | Little applies |
| 10 | Help and documentation | n/a | Persuade surface |
| Total | | 22/32 | Acceptable |

## Priority issues
1. [P1] Positioning thin in hero: "MIT" absent from first view; "agentic design system" only as lowercase grey lede clause. Fix: name it in the lede, pull "MIT licensed, no account" up near counts/install. /impeccable clarify
2. [P1] Role tabs split from their copy by ~700px canvas. Fix: lens headline/line/actions under tabs or beside canvas; render Designers theme-studio link. /impeccable layout
3. [P2] Fold ends on faint ghost; mobile canvas unreadable (~4px text), Agent labels overflow onto Pause. /impeccable layout + adapt
4. [P2] Flat rhythm after hero: four identical centred H2 sections; library leads with Components/"atoms", against biggest-first build order. /impeccable bolder or layout
5. [P3] Library polish: Components-tab captions misaligned (Tool call card, Context window +16px); truncated descriptions; preview H3s pollute outline; tab names read "Components154". /impeccable polish

## Detector
CLI detect: 0 findings (default and type). Browser overlay: extreme-negative-tracking (kit token -0.06em on H1/H2, real, kit-level), overused-font Geist 84% (kit choice), bounce-easing (false positive, unused token), first-viewport-column-overflow phone (false positive). sloplint 0 FAIL.

## Unslop audit
Stacked centred hero (accepted: product view below); install snippet as third action under buttons; library cards rise on scroll; exit keyframe animates filter blur(8px); kit ShimmerText on "Running…" (demo of live state, ok); New badge quiet (ok); neutral radial tone in libraryStage (ok). No gradients, glows, emoji, uppercase, hype, exclamation.
