### Changed

- **RunLanes renders its own frame.** The board sits on the muted surface with a faint border, a 12px surface radius and space-3 padding, in Light and Dark, so step cards read as chips on it. Don't wrap it in a Card.
- **RunLanes pins the lane column.** When the board scrolls sideways, the agent column (icon, name, role) stays on the start side on the frame's surface, and a faint end border shows on it only once the board has left the start. Keyboard focus and `scrollIntoView` stop beside the pinned column instead of under it. RTL-safe.
- **RunLanes connectors end plainly.** The small circle where a connector leaves a step is gone; lines keep their colours and arrowheads, and the start and end marks stay.
