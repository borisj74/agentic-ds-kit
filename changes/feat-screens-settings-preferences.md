### Added

- **Screens: whole pages you import once.** A new contract kind (`"kind": "screen"`, contracts in `contracts/screens/`) for full pages with their own nav, `<main>`, and built-in loading and empty states. Screens are listed apart from components and blocks by `list_components` (`kind: "screen"`), `questions` (`--group screen`), `add --list`, the README catalog and `/llms.txt`; `npx agentic-ds-kit add <screen>` prints the import instead of copying files.
- **SettingsPreferencesScreen.** The first screen: a person's chat preferences (default model with Auto, language, appearance, chat tools as toggle tiles, custom instructions, saved memories with Forget per row) under a settings SideNav that moves into a Drawer on small screens, with a SaveBar. Props: `preferences`, `onSave`, `onNavigate`, `onForgetMemory`, `workspace`, `user`, `loading`, `empty`, `className`; sample data when `preferences` is left out. Docs at `/screens/settings-preferences`.

### Changed

- **Build order in AGENTS.md starts with screens.** Agents reach for a screen first, then a pattern, block, organism, molecule, atom.
