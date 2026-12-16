/** Rows and list props for the ListView baseline: every slot a row can fill, none of the newer props. */
export const ITEMS = [
  { id: "a", primary: "Ana Ruiz", secondary: "ana@acme.test", name: "Ana Ruiz", badge: "Admin", badgeTone: "brand", meta: "2h ago" },
  { id: "b", primary: "Invoice 2041", secondary: "Due 12 Dec", icon: "FileText", value: "$2,418.00", meta: "17 days late", metaTone: "danger", note: "$500 asked", noteTone: "warning" },
  { id: "c", primary: "Tax checker", secondary: "Every day", dot: "success", meta: "Just now", primaryAction: { id: "review", label: "Review", actionLabel: "Review Tax checker" }, actions: [{ id: "x", label: "Delete", danger: true }] },
  { id: "d", primary: "Fix login", priority: "high", secondary: "Auth", actions: [{ id: "e", label: "Edit" }, { id: "f", label: "Copy", icon: "Copy" }] },
  { id: "e", primary: "Disabled row", disabled: true, meta: "—" },
];
export const CASES = [
  {},
  { size: "sm", selection: "multiple", defaultSelected: ["a"] },
  { size: "lg", interaction: "drill", truncate: "both", flush: true },
];
