### Changed

- **Chat streams word by word.** Words fade in out of a light blur as they arrive, a little apart within each chunk of the stream. Text already on screen stays plain, and the message goes back to plain text when streaming ends. The caret breathes instead of blinking, and the step the agent is working on shimmers.
- **ThinkingAnimation's label shimmers slowly** (kit ShimmerText). The status name for screen readers is unchanged.
- **Skeleton hands off gently.** When `loading` turns off while the Skeleton is on screen, the content fades in where the placeholder was, with no wrapper element. Table rows fade their cells, so table markup stays valid. The shimmer sweep is slower (2.5s) and eases in and out.
- None of this moves under reduced motion.
