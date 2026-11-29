/** Roles that use the arrow keys themselves; the showcase leaves arrows alone on them. */
const ARROW_ROLES = new Set(["radio", "tab", "option", "menuitem", "menuitemradio", "menuitemcheckbox", "slider", "spinbutton", "gridcell", "treeitem", "combobox", "listbox", "textbox"]);

/** True when ← / → should change the showcase step: not in a text field, a dialog or a control that owns arrows. */
export function arrowStepsAllowed(event: KeyboardEvent): event is KeyboardEvent & { key: "ArrowLeft" | "ArrowRight" } {
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return false;
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return false;
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return true;
  if (target.closest("input, textarea, select, [contenteditable=''], [contenteditable='true'], [role='dialog'], [role='alertdialog']")) return false;
  const role = target.getAttribute("role");
  return !(role && ARROW_ROLES.has(role));
}
