import { contractIntent } from "./component-contract";

/**
 * Docs-only page leads for components whose contract intent runs past two sentences. The contract
 * intent stays the source of truth (agents and the MCP read it); the page shows this short lead and
 * the full intent further down.
 */
export const COMPONENT_LEADS: Record<string, string> = {
  agentfleet: "Deprecated: use AgentOverview. Several agents side by side, each card summing up its sub-agents.",
  agentlanes: "Deprecated: use AgentOverview with view=\"timeline\". One lane per agent over a time window.",
  agenttree: "An orchestrator and its sub-agents as a tree, with status, time and cost on every node.",
  appheader: "Product top chrome: brand mark, centred search and trailing actions.",
  assumptionlog: "The guesses an agent made without asking, so a person can confirm or correct them before they matter.",
  barlist: "A ranked list where each row's value shows as a quiet bar behind its label.",
  billingschedule: "A customer's billing schedule in a kit Card: every charge, the next one, or the failed one.",
  changesummary: "A compact card of what moved in a period: each metric before → after, with its delta.",
  chat: "Assistant panel with a header, a thread and a composer.",
  commentspanel: "A side panel that holds a page's comment threads, with an Open / Resolved / All filter.",
  commentthread: "One conversation on a document, invoice or task, with replies, mentions and a composer.",
  documentpreview: "One page of a document with the values an agent read from it highlighted.",
  donecheck: "After an agent says it is finished: each agreed \"done when\" check, with its proof.",
  experimentcard: "A compact A/B or A/B/n experiment with its status, result and one decision.",
  fileupload: "A drop zone with a Choose files button and a list of file rows with their progress.",
  guardraillog: "Every time a policy rule stepped in on an agent by itself, newest first.",
  inputotp: "One-time code or PIN as separate slots.",
  integrationpicker: "A filterable catalogue of integrations, one tile per provider with its status and one action.",
  invoicedocument: "A document view for an invoice or a credit note.",
  modal: "Dismissible overlay for short tasks, forms or extra detail.",
  modalcard: "The panel chrome for a modal: one shared header and footer.",
  navigationmenu: "Horizontal site nav with kit DropdownMenu dropdowns.",
  notificationstack: "The in-app inbox of product notifications, behind a bell with the unread count.",
  pagination: "Page navigation with previous, next, page numbers and ellipsis.",
  popover: "A panel anchored to a trigger.",
  pricingplans: "An in-product plan comparison for upgrades, with a Monthly / Yearly switch.",
  progress: "Task completion as a bar or circle, or an indeterminate bar when the percent is not known.",
  progresssteps: "Ordered wizard steps as numbered circles, each with a status word.",
  radiogroup: "Choose exactly one option from a small visible set.",
  runlanes: "One multi-agent run as swimlanes, with every handoff drawn between lanes.",
  savebar: "A bar at the bottom of a form page that says what is unsaved and holds Discard and Save changes.",
  scoreboard: "A strip of two to six Scorecards, and the only metric picker.",
  section: "Grouped page block with an optional heading, description and actions.",
  select: "Choose one or several options from a list.",
  setupguide: "A first-run checklist with overall progress and one action per task.",
  sidenav: "Product side nav with a brand header and icon items that closes to an icon rail.",
  skeleton: "Gray placeholder shapes that keep the page's layout while content loads.",
  slider: "Pick a value or a range along a track.",
  spinner: "Spinning circular loader for short waits of unknown length.",
  switch: "Immediate on/off setting.",
  table: "Simple semantic table for invoices, lists and text rows.",
  tabs: "Switch between related views in place.",
  taginput: "Tags the person types; Enter or a delimiter adds one.",
  taskboard: "A Kanban board of columns and task cards.",
};

/** The lead a component page shows: the short docs lead, or the contract intent when that is short already. */
export function componentLead(id: string): string {
  return COMPONENT_LEADS[id] ?? contractIntent(id);
}

/** Sentences in a lead, for the 1–2 sentence rule. */
export function sentenceCount(text: string): number {
  return text
    .trim()
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"\u201c])/)
    .filter(Boolean).length;
}
