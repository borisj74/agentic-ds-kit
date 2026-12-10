### Changed

- **AgentInbox shows one request at a time.** The item in `selectedId` is in front, in full. With no selection, or when the selection is filtered out, the first item is in front. A meta line shows the unread dot, the type and how long it has waited. A kit Pagination (compact, sm) steps through the filtered items and calls `onSelect`. The other items wait under "Up next · N" as one-line rows with fixed lanes for the dot, icon, agent, preview and time. Picking a row brings it to the front and moves keyboard focus there. The list-and-detail split is gone.
- **AgentInbox is capped at `--layout-drawer-lg` (36rem)** and no longer stretches to fill wide parents.
- **AgentInbox icons use hue only where you are needed or something broke.** Approval stays warning and failure stays danger. Question and recap icons are muted.
- **Narrow AgentInbox (under 30rem) moves Mark all read into the header** as an IconButton with a Tooltip, so the filter gets the full toolbar. Mark all read now uses the CheckCheck icon.
- **AgentInbox motion runs only on live changes.** A new item in front fades in, and rows that arrive after the first render open and rise in. The first load is still. Both are off under reduced motion.
- **AgentInbox loading** shows a Skeleton shaped like the new layout.
