### Added

- **HoverCard: a read-only preview card on hover or focus of one trigger.** It fades and rises in from its trigger's side, flips when there is no room and stays inside the viewport. Hover waits `delay` (default 150ms); focus shows it at once; Enter and Space toggle it instead of activating the trigger; Escape, a pointer down outside or focus moving away closes it (on the shared Escape stack). On touch the first tap pins it open and the trigger's own click runs on the next tap. `content` is a slot for read-only kit pieces and stays in the DOM as the trigger's description. Under prefers-reduced-motion it shows and hides with no motion.
- **CitedAnswer: citation hover card.** Hovering or focusing a citation mark opens a HoverCard with the site (icon and host), the source title and the passage, with the cited words marked. New optional `Citation.highlight` (the cited words inside `snippet`) and `Citation.favicon` (site icon URL; without it a neutral square tile shows the site's first letter. Every site icon sits on the same neutral tile with a hairline).
- **CitedAnswer: source stack.** The sources toggle is now one pill with the sites' icons overlapping and "N sources". The icons fan out a little on hover, the list glides open with its rows rising in turn, and one fill glides between source rows (the shared gliding highlight): it follows the row under the pointer, or the row whose mark is pointed at or focused, and rests on the clicked row. The mark glows with its row. In the list, only the lit or clicked row tints its cited words. No rise, fan, glide or stagger under prefers-reduced-motion.
- **KitLabels for CitedAnswer:** `sourceCount` ("5 sources") and `missingSourceCount` ("1 missing").

### Changed

- **CitedAnswer marks are buttons, not links.** They look the same. Enter and Space toggle the hover card; a mouse click (or a second tap) still opens the list and moves focus to the source. The pill reads "N sources" instead of "Used N sources". The source list stays mounted (inert while closed) so it can glide.
- **HelpPopover doNot** now points rich read-only previews to HoverCard.
- **CitedAnswer author mark is Lucide Bot**, like the kit's other agent marks, instead of Sparkles. A citation number no longer underlines on hover; the glow is the hover signal.
