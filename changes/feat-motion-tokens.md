### Added

- **`--motion-press-scale` (0.97) for press feedback.** Button's pressed scale now reads it instead of a raw value.
- **Motion durations, easings and roles now live in `tokens/tokens.json`** (`primitive.motionDuration`, `primitive.motionEase`, `semantic.motion.roles`), so `get_tokens` and the generator share one source. The CSS values are unchanged.

### Changed

- **Reduced motion now also sets `--motion-modal-duration`, `--motion-modal-exit-duration` and `--motion-expand-duration` to 0**, alongside enter, exit, tick and highlight. Interaction and overlay fades keep their timing.

### Deprecated

- **`--motion-fast` and `--motion-normal`.** Use `--motion-interaction-*` for hover, press and focus, and `--motion-overlay-*` (or `--motion-expand-*`) for overlays and expanding. Both stay as aliases for now.
