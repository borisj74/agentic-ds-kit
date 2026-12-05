### Changed

- **ToolCallCard, AgentMonitor, ContextWindow, MemoryPanel, CitedAnswer and DatePicker fill their container.** They were capped at 27.5rem, 26.25rem, 24rem (ContextWindow, MemoryPanel and CitedAnswer) and 20rem (DatePicker). The page or grid now sets the width, like the other agent cards.
- **Rails, tracks, dots and grid lines use `--border-faint` and `--border-strong`** instead of the primitive `--line-default` and `--line-strong`. Same colours in every theme.
- Slider's track and thumb, ColorPicker's swatches, channel thumb, preview and alpha label, and Table's row-menu column are sized with `--space-*` tokens. Same sizes as before.
