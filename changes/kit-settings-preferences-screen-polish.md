### Changed

- **Section `size="sm"` has a 16/24 title and 16px under the heading.** It was 18/24 with 8px. Use it for a sheet of stacked settings groups or a drawer panel; `md` and `lg` are unchanged.
- **Section `actions` may hold one Switch with its state word.** For a section the person turns on or off as a whole, such as custom instructions.
- **SettingsPreferencesScreen is one calm sheet.** The PageHeader and four Sections (Chats with model, language and appearance; Chat tools; Custom instructions with its Switch in the heading; What the assistant remembers) sit in one centred 40rem column, split by hairlines, with the memories as a plain list and a visible Forget. Copy follows the Paper board; the hint lines are gone.

### Added

- **MemoryPanel `variant="bare"`.** No frame, heading, count or row icons, for a page whose Section owns the title and count. Rows sit between hairlines and Forget is a visible text Button named "Forget: <memory>", still confirmed in the AlertDialog. The default stays `"panel"`.
- **SettingsPreferencesScreen `savedAt`.** Shown as given and passed to the SaveBar, so the saved state reads "Saved at 10:42" instead of "All changes saved".
