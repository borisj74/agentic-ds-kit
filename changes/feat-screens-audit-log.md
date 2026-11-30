### Added

- **AuditLogScreen.** The eighth screen: every action by people and agents in the workspace on one page. It has the shared app nav (Audit log under Settings; in a Drawer below `--grid-breakpoint-md`) and a PageHeader with a DateRangePicker and Export CSV. The filters are an All / People / Agents / System SegmentedControl with counts, a search Input, and Actor, Action type and Resource Selects. Below them a Table with the first column frozen lists each event:
  - **Time:** sortable, relative, inside a `<time datetime>` with the exact time as its title.
  - **Actor:** a person's Avatar, an agent's icon with "on behalf of" the person it acted for, or System.
  - **Action:** a Badge with tone, icon and word (Created, Updated, Deleted, Approved, Denied, Ran, Signed in, Sign-in failed, Permission changed). Deletes and failed sign-ins are danger, permission changes warning.
  - **Resource:** a link to Customer detail, Agents, Plan review or Settings.
  - **Details, IP / source** and a row menu (View details, Copy event ID, Filter by the actor).

  A row opens the event Drawer: what changed as a Field / Before / After table, the request, the linked run (Run / Handoffs) and Open resource. Load more sits under the Table and a kit Toast says what changed. Below `--grid-breakpoint-lg` IP / source moves to the Drawer, below `--grid-breakpoint-md` Details too; below `--grid-breakpoint-sm` the rows become cards. Props: `events`, `selectedId`, `onSelect`, `filters`, `onFiltersChange`, `range`, `onRangeChange`, `onExport`, `onAction`, `onNavigate`, `hasMore`, `onLoadMore`, `workspace`, `user`, `loading`, `empty`, `className`. Docs at `/screens/audit-log` with Default, Drawer open, Agents only, Filtered empty, No events yet and Loading states.

### Changed

- **Screen docs: Agents only state.** A screen contract's `states.page` may list `agents-only`, and the docs preview offers it.
