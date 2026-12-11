### Added

- **ChatComposer.** The prompt box from Chat is now its own kit component: one sheet with quiet tray chips for context, files and / @ tokens, a bare Textarea, and an sm toolbar inside it (Attach, a Mode menu, the model, the mic and Send). While the agent works the sheet keeps its shape: the edge goes faint, the other controls rest, the mic hides and Send becomes Stop.
- **Textarea `bare`.** Drops the border, fill, padding and resize handle so a textarea can sit inside a host surface that draws the edge and focus ring. Default `false`.
- **ModelPicker `appearance="ghost"`.** A borderless trigger with the model name and a chevron, for toolbars. Default stays `"outline"`.

### Changed

- **Chat's upgraded composer is ChatComposer.** Same props and behaviour; the composer is one sheet with its controls inside. Mode is now a menu (radio items) instead of a segmented control, the model picker is borderless, and the context chip sits inside the sheet with the files. While working with `onStop`, Attach, Mode and model rest and the mic hides.
