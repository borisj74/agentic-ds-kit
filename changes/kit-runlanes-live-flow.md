### Changed

- **RunLanes moves only where work is live.** One small dot loops on each handoff into a running step: an 1800 ms trip eased with `--motion-ease-in-out`, then a hidden rest of `--motion-duration-400`. Handoffs into done, failed, waiting and planned steps stay still, so a finished or waiting run has no moving dot. A done step's check still draws in once, when the step turns done. No dot under `prefers-reduced-motion`; the dot is `aria-hidden` and never takes pointer events or focus.
- **Known follow-up: RunLanes in RTL.** Connectors are measured left to right, so in RTL they don't follow the mirrored cards. This was already the case before this change. The dot follows its connector either way. A fix to the connector geometry will follow.
