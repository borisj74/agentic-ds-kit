### Added

- **ActivityFeed `variant="digest"`.** A handover view for catching up. Events with `needsYou: { reason?, action? }` lead in a Needs you card, each with its reason and one sm outline action. The action is labelled with `action`, defaults to Open, and calls `onOpen`. Everything else folds by person or agent: one line each with the event count, what they touched, the latest time and a chevron that opens their full rows with Reply and Open. Pass `since` to make the count line read "Since Wed 18:00 · 10 events, 2 need you". `feed` stays the default.

### Changed

- **ActivityFeed rows match the polished Paper boards.** In the feed variant, the Avatar tint now shows the kind of actor: agents get info and people get neutral, in place of a tint taken from the name. The Agent Badge stays. The status Badge moves to the end of the verb line and gets a tone icon (CircleCheck, CircleX or Clock). The time moves to a mono column at the row end. A person's detail sits behind a 2px rule and an agent's is muted. The type word ("Comment", "Agent run") is no longer shown, but screen readers still hear it in the event's sentence. Each day label shows its count.
- **ActivityFeed errors use the kit LoadError.** In all three variants, a failed load shows LoadError with Try again in place of Empty with Retry. It reads "Couldn't load activity." followed by the reason.
- **New ActivityFeed events rise in.** In the feed variant, an event newer than the newest one shown rises in once. The first render and Load more pages come in without motion, and the motion is off under `prefers-reduced-motion`.
