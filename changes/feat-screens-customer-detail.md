### Added

- **CustomerDetailScreen.** The sixth screen: one customer on one page. It has an app SideNav (Customers active; in a Drawer below `--grid-breakpoint-md`), a Customers breadcrumb, and the customer's square Avatar beside a PageHeader. The header shows the plan Badge, a status Badge in words (Active, Past due, Churn risk) and "Customer since". Its actions are Email, Run agent (the page's one solid primary) and a row menu: Pause or Resume billing, Export, and Delete customer, which asks first in an AlertDialog. A past-due account gets a warning Alert with View invoices and Email the billing contact. Four Scorecards follow: MRR with its change, Balance due with the overdue total, Lifetime value, and Health score with a Meter and Good, Fair or At risk in words. Then come Tabs beside an account rail:
  - **Overview:** an overdue Alert, Contacts, Billing details and Notes.
  - **Invoices:** a Table with the frozen first column and a row menu (View, Download PDF, Send reminder, Void).
  - **Subscriptions:** a Card per plan with seats, price and renewal.
  - **Activity:** a ListView by day with an icon per kind.
  - **Agents:** status, last action, View run and Open agent.
  - **Rail:** the account owner, tags, the next renewal and quick actions (Create invoice, Send statement, Log call).

  Below `--grid-breakpoint-md` the rail goes under the tabs. Below `--grid-breakpoint-sm` invoices become cards. Props: `customer` (`null` shows Not found), `invoices`, `subscriptions`, `activity`, `agents`, `tab`, `onTabChange`, `onAction`, `onNavigate`, `workspace`, `user`, `loading`, `className`. Docs at `/screens/customer-detail` with Default, Loading, Not found, Past due, Invoices tab and Activity tab states.

### Changed

- **Screen docs: Past due, Invoices tab and Activity tab states.** A screen contract's `states.page` may list `past-due`, `invoices-tab` and `activity-tab` after `default`, `loading` and `empty`, and the docs preview offers them. A screen's docs can rename a state in the toolbar (Customer detail shows `empty` as "Not found").
