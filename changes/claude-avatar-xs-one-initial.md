### Fixed

- **Avatar xs shows one initial.** Two letters (MM, MW, WW) spilled out of the 20px circle; xs now shows the first letter only, like Tag sm. The full name is still the accessible name. Sizes sm and up keep two letters.
- **AvatarGroup +N no longer cuts off two-digit counts.** At xs, +12 and up were clipped by the 20px circle. The count now starts as a circle and grows into a pill when the number needs more room, at every size.
