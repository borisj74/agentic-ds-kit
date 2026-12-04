### Added

- **ContextWindow shows a compaction.** Pass `compaction={{ status, before, summary }}`. While it runs, a shimmering status line takes the place of the near-limit notice, so the bar stays put (compact: a spinner). Once compacted, the card shows the tokens and share freed, the count before, and a collapsed "Earlier context summarized" row with the summary. Pass `onUndo` for an Undo button (icon-only with a tooltip in compact); clear `compaction` and restore `used` to undo. The bar glides to its new fill only on these live changes; first load, Trim and reduced motion stay instant. A live region announces "Compacted, freed N tokens" and "Compaction undone".

### Changed

- **ContextWindow's bar has no outline.** The track lost its hairline border (and the limit-unknown bar its dashed one). The empty part is a plain tray fill, so the full length still shows. Segment splits, rounded ends and fill colours are unchanged.
- **ContextWindow's Trim oldest is a soft button in every state.** It was ghost when there was room and outline near the limit or full; it now matches the soft Undo beside it.
