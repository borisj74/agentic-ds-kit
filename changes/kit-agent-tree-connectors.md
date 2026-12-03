### Changed

- **AgentTree rows join one at a time, and the connectors draw to each one.** On first load, rows join in tree order, and the next row starts only after the one before it has risen in. For each row:
  1. Its space opens. The height eases from 0 over `--motion-duration-400` (320ms) with `--motion-ease-out`.
  2. The parent's rail draws down to it.
  3. Its branch draws out to its mark.
  4. The row rises in with the kit's blur-rise (`--motion-enter-duration`, `--motion-enter-easing`, `--motion-enter-blur`).

  After first load, only newly added rows animate. Opening a folded branch just shows its rows. The old fade on every row mount is gone. Rows waiting to join carry `data-join-wait` in the markup, server render included, so a row never shows and then hides. The wait state hides rows only under `@media (scripting: enabled) and (prefers-reduced-motion: no-preference)`: without JS, or under reduced motion, rows show at once.
- **AgentTree contract:** the a11y line now reads "entry motion animates height, opacity, transform and blur; off under prefers-reduced-motion".
- **AgentTree connectors are measured from the rendered marks.** Each child has its own rail segment, from its parent or from where the sibling above turns off, and a branch that turns on a `--radius-lg` corner into its mark. The lines follow rows as they move. Lines are coloured per segment: a child's rail segment and branch are grey (`--line-default`) while it is queued, the pale info tint (`--status-info-border`) once it has started, and the error border (`--status-danger-border`) when it failed. A status change crossfades the colour over `--motion-duration-400`. The connectors are one svg drawn after layout, so they are not in the server markup. Status still reads from icon and text.
- **RunLanes connectors draw in, and the running handoff carries a soft tint and a dot.** A handoff draws in with `stroke-dashoffset` once its target step starts, and planned handoffs keep their dashes. A handoff into running work now takes the soft `--status-info-border` tint, as AgentTree does, instead of the strong brand blue. The tint draws along the line over `--motion-duration-400` and fades out when the handoff leaves the running path. A dot loops along each running handoff.
- **Every started connector carries a dot, in AgentTree and RunLanes.** Running paths loop their dot. A finished, failed or waiting step gets one trip that lands on its status icon. On a done step the check then draws in once, over `--motion-duration-300`. Queued and pending steps get no dot until they start. In AgentTree a dot starts only once its whole route is drawn. In RunLanes dots start one after another, a `--motion-duration-150` step apart.
- **Timings with no motion token:**
  - A rail or branch draws at 520px/s, clamped to 100–260ms. The clamp sits between `--motion-duration-100` (120ms) and `--motion-duration-300` (240ms), but no token matches it.
  - The dot moves at about 170px/s, and each trip takes 1.8–3.4s. The time comes from the path length. It eases with `--motion-ease-in-out`, the nearest token to the sine ease-in-out it was designed with.
- Under `prefers-reduced-motion`, everything shows at once: rows in place, connectors fully drawn, checks shown, no dots.
