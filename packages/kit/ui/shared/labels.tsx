"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";

/**
 * Screen-reader labels the kit writes itself (close buttons, pager arrows, picker panels…).
 * English by default. Wrap the app (or one subtree) in KitLabelsProvider to translate or reword
 * them; any key you leave out keeps its English default. A component's own `ariaLabel` /
 * `aria-label` prop, where it has one, still wins over these.
 */
export interface KitLabels {
  /** Drawer, ModalCard: the X button. */
  close: string;
  /** Modal: the click-away scrim. */
  closeDialog: string;
  /** Toast: the X button. */
  dismiss: string;
  /** AlertDialog: the group around Cancel / action. */
  dialogActions: string;
  /** Pagination (full): arrow buttons, visible text or icon-only. */
  previous: string;
  next: string;
  /** Pagination (compact, or icon-only): arrow buttons. */
  previousPage: string;
  nextPage: string;
  /** Pagination compact: the visible status, e.g. "2 of 10". */
  pageOf: (page: number, count: number) => string;
  /** Pagination: the spoken status, e.g. "Page 2 of 10". Also the visible text for status="page". */
  pageStatus: (page: number, count: number) => string;
  /** Pagination: the nav landmark name, when no aria-label is passed. */
  pagination: string;
  /** Pagination showFirstLast: the icon-only first and last page buttons. */
  firstPage: string;
  lastPage: string;
  /** Pagination pageSizeOptions: the visible text beside the page-size Select, and its name. */
  rowsPerPage: string;
  /** Pagination status="range": the visible text, e.g. "26–50 of 240". */
  resultRange: (start: number, end: number, total: number) => string;
  /** Pagination status="range": the spoken text, e.g. "Showing 26 to 50 of 240 results". */
  resultRangeStatus: (start: number, end: number, total: number) => string;
  /** DatePicker, DateRangePicker, DateTimePicker: month arrows. */
  previousMonth: string;
  nextMonth: string;
  /** DatePicker / DateRangePicker / DateTimePicker panels. */
  chooseDate: string;
  chooseDates: string;
  chooseDateAndTime: string;
  /** DateRangePicker: the preset buttons group. */
  presets: string;
  /** DateRangePicker footer: the typed start and end fields, and the word between them. */
  startDate: string;
  endDate: string;
  rangeTo: string;
  /** DateTimePicker: the time field. */
  time: string;
  /** TimePicker segments. */
  hour: string;
  minute: string;
  period: (current: string) => string;
  /** Carousel. */
  previousSlide: string;
  nextSlide: string;
  slide: (index: number, count: number) => string;
  /** NumberInput steppers. */
  decreaseValue: string;
  increaseValue: string;
  /** Tag, Badge: the remove button. */
  remove: (name: string) => string;
  /** FileUpload. */
  files: string;
  uploading: (fileName: string) => string;
  retry: string;
  /** LoadError (and every kit piece that shows one): the retry Button. */
  tryAgain: string;
  retryFile: (fileName: string) => string;
  removeFile: (fileName: string) => string;
  /** TagInput: the suggestion list. */
  suggestions: string;
  /** TagInput: a typed tag that is already in the list. */
  tagExists: (tag: string) => string;
  /** TagInput: maxTags is reached. */
  tagLimit: (max: number) => string;
  /** TagInput: count for screen readers when maxTags is set. */
  tagCount: (count: number, max: number) => string;
  /** TagInput: first Backspace on an empty query highlights the last tag. */
  removeTagHint: (tag: string) => string;
  /** DropdownMenu: the search field. */
  searchOptions: string;
  /** Command: the key footer ("↑↓ Navigate", "↵ Open"; Esc uses `close`). */
  navigate: string;
  openItem: string;
  /** Command: the live result count read after each search, e.g. "3 results". */
  resultCount: (count: number) => string;
  /** Command: the Spinner while `loading`. */
  loadingResults: string;
  /** Command onAsk row: label, hint with no query, and hint with a query. */
  ask: string;
  askHint: string;
  askAbout: (query: string) => string;
  /** Calendar. */
  chooseMonth: string;
  calendarView: string;
  month: string;
  allDay: string;
  /** Calendar: the inline New event card, its full form and the narrow Week day row. */
  newEvent: string;
  moreOptions: string;
  deleteEventConfirm: (title: string) => string;
  keep: string;
  kbdSave: string;
  kbdDiscard: string;
  dayOfWeek: string;
  /** Chat. */
  conversation: string;
  suggestedPrompts: string;
  send: string;
  /** Chat: the composer description when a context chip is set. */
  chatContext: (label: string) => string;
  /** Chat: the suggestion and recent headings in the empty state. */
  chatSuggested: string;
  chatRecent: string;
  /** Chat: Stop while thinking, and the composer placeholder meanwhile. */
  chatStop: string;
  /** Chat: the chip above the composer when a plan waiting for approval is scrolled out of view. */
  chatPlanWaiting: string;
  chatWorking: string;
  /** Chat: the composer placeholder once the thread has messages (the placeholder prop still wins). */
  chatFollowupPlaceholder: string;
  /** Chat: the collapsed step row on an answer, like "3 steps · 2.4s". */
  chatSteps: (count: number, duration?: string) => string;
  /** Chat composer: the attach button, the drop zone, and the spoken notice when an upload fails. */
  composerAttach: string;
  composerDrop: string;
  composerAttachFailed: (fileName: string) => string;
  /** Chat composer: the Ask / Edit / Plan control (Edit uses `edit`), its group name and the spoken notice on a change. ToolConnections' Ask permission uses it too. */
  modeAsk: string;
  modePlan: string;
  composerMode: string;
  composerModeChanged: (mode: string) => string;
  /** Chat composer: the placeholder in Edit and Plan (Ask keeps the Chat placeholder). */
  composerEditPlaceholder: string;
  composerPlanPlaceholder: string;
  /** Chat composer: Send's name in Edit and Plan (Ask uses `send`). */
  sendEdit: string;
  sendPlan: string;
  /** Chat composer: the mic, its Stop, and the spoken notices when recording starts and stops. */
  dictate: string;
  dictationStop: string;
  dictationStarted: string;
  dictationStopped: string;
  /** Chat composer: the "/" command list and the "@" mention list. */
  composerCommands: string;
  composerMentions: string;
  /** Chat: the error's secondary action. */
  chatCopyDetails: string;
  /** CodeSnippet: the code region with no title or language, or "<language> code". */
  code: string;
  languageCode: (language: string) => string;
  /** CodeSnippet copy button after copying (before, it uses `copy`). */
  copied: string;
  /** MessageActions and CodeSnippet (MessageActions retry uses `retry`). */
  copy: string;
  edit: string;
  goodResponse: string;
  badResponse: string;
  moreActions: string;
  /** Tabs overflow="more": the trigger that holds the tabs that don't fit. */
  moreTabs: string;
  whatWentWrong: string;
  /** Alert: the tone word in the header, e.g. "Warning · Billing". ToolConnections' error status uses `danger`. */
  info: string;
  success: string;
  warning: string;
  danger: string;
  /** Avatar presence: the word added to the avatar name, e.g. "Ana Ruiz, Online". */
  online: string;
  away: string;
  offline: string;
  /** AvatarGroup: the +N leftover count, e.g. "3 more". */
  moreAvatars: (count: number) => string;
  /** MultiSelect: what the +N overflow Count counts, read as "2 more selected". */
  moreSelected: string;
  /** Delta goodWhen: the word before a judged change, e.g. "Better · +6.3 pts". */
  better: string;
  worse: string;
  /** insight-stack pattern: the toggle under each finding that shows its evidence. */
  why: string;
  /** insight-stack pattern: the word beside the confidence value, and the confidence Meter's name. */
  confidence: string;
  /** app-shell pattern: the skip link, first in the tab order, that jumps to the page's main content. */
  skipToMain: string;
  /** Field: the muted word after the label when `optional` is set. */
  optional: string;
  /** Field: the word beside the label when `changed` is set (a value edited since the last save). */
  edited: string;
  /** Input passwordToggle: the eye button. Its aria-pressed says whether the password shows. */
  showPassword: string;
  /** ScheduledRuns: the Card title and list name. */
  scheduledRuns: string;
  /** ScheduledRuns: the count Badge under the title, e.g. "5 schedules". */
  scheduleCount: (count: number) => string;
  /** ScheduledRuns: the header Button that calls onCreate. */
  newSchedule: string;
  /** ScheduledRuns: the row Switch's accessible name, e.g. "Daily digest on schedule"; on/off is its checked state. */
  scheduleOn: (name: string) => string;
  /** ScheduledRuns: the state words on a paused row and on a run in progress. */
  paused: string;
  running: string;
  /** ScheduledRuns: the last result words. */
  runDone: string;
  runFailed: string;
  runSkipped: string;
  /** ScheduledRuns: the next run at the row end, e.g. "Next in 4 min". `relative` comes from relativeIn. */
  nextRun: (relative: string) => string;
  /** ScheduledRuns: the last result with its time, e.g. "Failed 2 h ago". `relative` comes from relativeAgo. */
  lastRunAt: (result: string, relative: string) => string;
  /** A time ahead, e.g. "in 4 min". amount is a whole number of unit; 0 means it is due now. */
  relativeIn: (amount: number, unit: RelativeUnit) => string;
  /** A time behind, e.g. "2 h ago". amount is a whole number of unit; 0 means just now. */
  relativeAgo: (amount: number, unit: RelativeUnit) => string;
  /** TerminalStream: the Card title and list name. */
  terminal: string;
  /** TerminalStream: the icon button that copies a command (its Tooltip too). */
  copyCommand: string;
  /** TerminalStream: the icon button that copies a command's whole output (its Tooltip too). */
  copyOutput: string;
  /** TerminalStream: opens folded output, e.g. "Show all 48 lines". */
  showAllLines: (count: number) => string;
  /** TerminalStream: folds open output back. */
  showLess: string;
  /** TerminalStream: a command waiting its turn. */
  queued: string;
  /** TerminalStream: a command the person stopped. */
  stopped: string;
  /** TerminalStream: a failed command's exit code, e.g. "Exit 1". */
  exitCode: (code: number) => string;
  /** CitedAnswer: the sources pill, e.g. "5 sources". */
  sourceCount: (count: number) => string;
  /** CitedAnswer: added to the sources pill when some are gone, e.g. "1 missing". */
  missingSourceCount: (count: number) => string;
  /** CitedAnswer trail: the folded web search summary, e.g. "Searched 3 queries · Read 8 sources". */
  webSearchSummary: (queries: number, sources: number) => string;
  /** KnowledgeSources: the Card title and list name. */
  knowledgeSources: string;
  /** KnowledgeSources: the Empty title when there are no sources. */
  noSources: string;
  /** KnowledgeSources: the Button that opens the Add source menu. */
  addSource: string;
  /** KnowledgeSources: the Add source menu item that opens the file picker. */
  uploadFiles: string;
  /** KnowledgeSources: the Add source menu item, and step title, for adding a website by address. */
  addWebsite: string;
  /** KnowledgeSources: the Add source menu item, and step title, for connecting a folder. */
  connectFolder: string;
  /** KnowledgeSources: the Connect a folder step when there is nothing left to connect. */
  allFoldersConnected: string;
  /** KnowledgeSources: why an uploaded file was turned down for its size, e.g. "Larger than 20.0 MB". */
  fileTooLarge: (limit: string) => string;
  /** KnowledgeSources: why an uploaded file was turned down for its type. */
  fileTypeNotAccepted: string;
  /** KnowledgeSources: the website field label. */
  websiteUrl: string;
  /** KnowledgeSources: the Button joined to the website field. */
  add: string;
  /** KnowledgeSources: the website field error when the address does not parse. */
  invalidUrl: string;
  /** KnowledgeSources: the website field error when the site is already a source. */
  sourceExists: (address: string) => string;
  /** KnowledgeSources: a source being indexed. */
  indexing: string;
  /** KnowledgeSources: a source that is indexed and in use. */
  ready: string;
  /** KnowledgeSources: the type word for a file source. */
  sourceFile: string;
  /** KnowledgeSources: the type word for a website source. */
  sourceWebsite: string;
  /** KnowledgeSources: the type word for a folder source. */
  sourceFolder: string;
  /** KnowledgeSources: a website's indexed pages, e.g. "142 pages". */
  pageCount: (count: number) => string;
  /** KnowledgeSources: a folder's files, e.g. "38 files". */
  fileCount: (count: number) => string;
  /** KnowledgeSources: the header status line, sources indexing now, e.g. "2 indexing". */
  indexingCount: (count: number) => string;
  /** KnowledgeSources: the header status line, sources that failed, e.g. "1 failed". */
  failedCount: (count: number) => string;
  /** RunCost: the state word near the cap, also announced once in its live region. */
  runNearCap: string;
  /** RunCost: the muted line when the run has paused at its cap, also announced once. */
  runPausedAtCap: string;
  /** RunCost: announced once when the cap goes up, e.g. "Cap raised to $20.00". `cap` is formatted. */
  runCapRaised: (cap: string) => string;
  /** RunCost: the tick's Tooltip and the end of the bar's name, e.g. "Pauses at 80%". */
  runPausesAt: (percent: number) => string;
  /** ParallelAttempts: the main action on a finished attempt. Its name adds the attempt, e.g. "Use this one: Opus". */
  useThisOne: string;
  /** ParallelAttempts: the winner's badge, also announced once after the attempt label when it is picked. */
  attemptPicked: string;
  /** ParallelAttempts: the quiet mark on the first attempt to finish while you watch. */
  attemptFirst: string;
  /** ParallelAttempts: the line the other attempts fold into after a pick, e.g. "2 other attempts". */
  otherAttempts: (count: number) => string;
  /** ParallelAttempts: drop an attempt you will not use. */
  discard: string;
  /** ParallelAttempts: take back the pick, so every attempt is open again. */
  undo: string;
  /** ToolConnections: the card title and list name. */
  toolConnections: string;
  /** ToolConnections: fix a broken connection, and Disconnect in its menu. */
  reconnect: string;
  disconnect: string;
  /** ToolConnections: status words (error uses `danger`). */
  testing: string;
  connected: string;
  disconnected: string;
  /** ToolConnections: the Off / Ask / Allow control (Ask uses `modeAsk`). */
  permissionOff: string;
  permissionAllow: string;
  /** ToolConnections: spoken notices for a test result, a reconnect and a permission change. */
  testPassed: (name: string) => string;
  testFailed: (name: string, reason?: string) => string;
  reconnected: (name: string) => string;
  permissionChanged: (tool: string, permission: string) => string;
  /** ToolConnections: the header action that checks every connection. */
  testAll: string;
  /** ToolConnections: the footer line while checks run, e.g. "Testing 4 connections". */
  testingCount: (count: number) => string;
  /** ToolConnections: the footer line after checks, e.g. "4 of 4 healthy". */
  healthyCount: (ok: number, total: number) => string;
  /** ToolConnections: the menu that lists tools you can add. */
  connectTool: string;
  /** ToolConnections: the detail line on a row that was just added. */
  justConnected: string;
  /** ToolConnections: hints on the Off / Ask / Allow options. */
  permissionOffHint: string;
  permissionAskHint: string;
  permissionAllowHint: string;
  /** ToolConnections: names a tool's Off / Ask / Allow group, e.g. "Slack permission". */
  permissionGroup: (name: string) => string;
  /** FileExplorer: the word for each status letter (M, A, D), read with the file name. */
  fileModified: string;
  fileAdded: string;
  fileDeleted: string;
  /** FileExplorer: what a folder's dot says, read with the folder name. */
  folderHasChanges: string;
  /** FileExplorer: the filter field's label and placeholder. */
  filterFiles: string;
  /** FileExplorer: the toggle that hides untouched files. */
  onlyChanged: string;
  /** FileExplorer: the button in the no-match state. */
  clearFilter: string;
  /** FileExplorer: the footer count while Only changed is on, e.g. "6 files changed". */
  filesChanged: (count: number) => string;
  /** FileExplorer: the filter result, announced and used as the no-match title at 0. */
  filesMatch: (count: number) => string;
  /** FileExplorer: announced when Only changed turns on or off. */
  onlyChangedState: (on: boolean) => string;
  /** AnomalyDetail: the chart Card title. */
  anomalyWhatHappened: string;
  /** AnomalyDetail: the cause card eyebrow, before " · <agent>". */
  anomalyLikelyCause: string;
  /** AnomalyDetail: the cause card title when the agent has no likely cause yet. */
  anomalyNoCause: string;
  /** AnomalyDetail: the evidence heading. */
  anomalyEvidence: string;
  /** AnomalyDetail: the ruled-out list name. */
  anomalyRuledOut: string;
  /** AnomalyDetail: the cause card's primary and secondary actions. */
  anomalyReviewFix: string;
  anomalyNotTheCause: string;
  /** AnomalyDetail: the status Badge word. */
  anomalyStatus: (status: "open" | "fixing" | "resolved" | "dismissed") => string;
  /** AnomalyDetail: the severity Badge words, e.g. "High severity". */
  anomalySeverity: (severity: "low" | "medium" | "high") => string;
  /** AnomalyDetail: the confidence in words, e.g. "High confidence". */
  anomalyConfidence: (confidence: "low" | "medium" | "high") => string;
  /** AnomalyDetail: a ruled-out row's verdict Badge word. */
  anomalyVerdict: (verdict: "ruled-out" | "unverified") => string;
  /** AnomalyDetail: names the deadline line under the header for screen readers, before its text. */
  anomalyDeadline: string;
  /** AnomalyDetail: the considered Card title, e.g. "What Usage watcher considered". */
  anomalyConsidered: (agent?: string) => string;
  /** AnomalyDetail: the considered Card's count line, e.g. "1 likely · 3 ruled out · 1 not checked". */
  anomalyConsideredCount: (likely: number, ruledOut: number, unverified: number) => string;
  /** AnomalyDetail: the Evidence line, from the first event to the last, e.g. "7 h 46 min from first to last event, oldest first". */
  anomalyEvidenceSpan: (minutes: number) => string;
  /** AnomalyDetail: before the evidence numbers the likely cause cites, e.g. "Backed by evidence". */
  anomalyBackedBy: string;
  /** AnomalyDetail: the action on an unverified cause row. */
  anomalyCheckNow: string;
  /** FailureClusters: a list group's name. */
  failureGroup: (group: "attention" | "known" | "fixed") => string;
  /** FailureClusters: the lead's count of causes that need a person, e.g. "3 need a look". */
  failureNeedLook: (count: number) => string;
  /** FailureClusters: a regressed row's words in place of the trend, e.g. "Fixed Thu, back this period". */
  failureBack: (fixedAt?: string) => string;
  /** FailureClusters: a fact label in the opened cause. */
  failureFact: (fact: "runs" | "agents" | "firstSeen" | "lastSeen") => string;
  /** FailureClusters: the chart reading, e.g. "18 since 21:00, over 3 times the average". `ratio` is the last bucket over the average. */
  failureChartRead: (last: number, since: string | undefined, ratio: number) => string;
  /** FailureClusters: the chart's average guide, e.g. "Average 5". */
  failureAverage: (average: number) => string;
  /** FailureClusters: the dashed comparison series, from the time filter, e.g. "Previous 24 hours". */
  failurePrevious: (time?: string) => string;
  /** FailureClusters: the recent runs Card title. */
  failureRecentRuns: string;
  /** FailureClusters: the recent runs Card description, e.g. "3 most recent failed runs for Stripe 429 rate limit". */
  failureRecentRunsFor: (count: number, cause: string) => string;
}

/** The unit relativeIn and relativeAgo count in. */
export type RelativeUnit = "second" | "minute" | "hour" | "day";

const RELATIVE_UNIT: Record<RelativeUnit, string> = { second: "s", minute: "min", hour: "h", day: "d" };

export const DEFAULT_KIT_LABELS: KitLabels = {
  close: "Close",
  closeDialog: "Close dialog",
  dismiss: "Dismiss",
  dialogActions: "Dialog actions",
  previous: "Previous",
  next: "Next",
  previousPage: "Previous page",
  nextPage: "Next page",
  pageOf: (page, count) => `${page} of ${count}`,
  pageStatus: (page, count) => `Page ${page} of ${count}`,
  pagination: "Pagination",
  firstPage: "First page",
  lastPage: "Last page",
  rowsPerPage: "Rows per page",
  resultRange: (start, end, total) => (total === 0 ? "0 of 0" : `${start}–${end} of ${total}`),
  resultRangeStatus: (start, end, total) =>
    total === 0 ? "No results" : `Showing ${start} to ${end} of ${total} results`,
  previousMonth: "Previous month",
  nextMonth: "Next month",
  chooseDate: "Choose date",
  chooseDates: "Choose dates",
  chooseDateAndTime: "Choose date and time",
  presets: "Presets",
  startDate: "Start date",
  endDate: "End date",
  rangeTo: "to",
  time: "Time",
  hour: "Hour",
  minute: "Minute",
  period: (current) => `Period, ${current}`,
  previousSlide: "Previous slide",
  nextSlide: "Next slide",
  slide: (index, count) => `Slide ${index} of ${count}`,
  decreaseValue: "Decrease value",
  increaseValue: "Increase value",
  remove: (name) => `Remove ${name}`,
  files: "Files",
  uploading: (fileName) => `Uploading ${fileName}`,
  retry: "Retry",
  tryAgain: "Try again",
  retryFile: (fileName) => `Retry ${fileName}`,
  removeFile: (fileName) => `Remove ${fileName}`,
  suggestions: "Suggestions",
  tagExists: (tag) => `${tag} is already added`,
  tagLimit: (max) => `Up to ${max} tags. Remove one to add another`,
  tagCount: (count, max) => `${count} of ${max} tags`,
  removeTagHint: (tag) => `Press Backspace to remove ${tag}`,
  searchOptions: "Search options",
  navigate: "Navigate",
  openItem: "Open",
  resultCount: (count) => (count === 1 ? "1 result" : `${count} results`),
  loadingResults: "Loading results",
  ask: "Ask Chat",
  askHint: "Ask about your workspace",
  askAbout: (query) => `Ask about “${query}”`,
  chooseMonth: "Choose month",
  calendarView: "Calendar view",
  month: "Month",
  allDay: "All day",
  newEvent: "New event",
  moreOptions: "More options",
  deleteEventConfirm: (title) => `Delete ${title}?`,
  keep: "Keep",
  kbdSave: "save",
  kbdDiscard: "discard",
  dayOfWeek: "Day of week",
  conversation: "Conversation",
  suggestedPrompts: "Suggested prompts",
  send: "Send",
  chatContext: (label) => `Asking about ${label}`,
  chatSuggested: "Suggested",
  chatRecent: "Recent",
  chatStop: "Stop",
  chatPlanWaiting: "Plan waiting for approval",
  chatWorking: "Working…",
  chatFollowupPlaceholder: "Ask a follow-up",
  chatSteps: (count, duration) => `${count} ${count === 1 ? "step" : "steps"}${duration ? ` · ${duration}` : ""}`,
  composerAttach: "Attach files",
  composerDrop: "Drop files to attach",
  composerAttachFailed: (fileName) => `${fileName} failed to upload`,
  modeAsk: "Ask",
  modePlan: "Plan",
  composerMode: "Mode",
  composerModeChanged: (mode) => `${mode} mode`,
  composerEditPlaceholder: "Describe the change",
  composerPlanPlaceholder: "What should the plan cover?",
  sendEdit: "Send edit",
  sendPlan: "Ask for a plan",
  dictate: "Dictate",
  dictationStop: "Stop dictation",
  dictationStarted: "Recording started",
  dictationStopped: "Recording stopped",
  composerCommands: "Commands",
  composerMentions: "Mentions",
  chatCopyDetails: "Copy details",
  code: "Code",
  languageCode: (language) => `${language} code`,
  copied: "Copied",
  copy: "Copy",
  edit: "Edit",
  goodResponse: "Good response",
  badResponse: "Bad response",
  moreActions: "More actions",
  moreTabs: "More",
  whatWentWrong: "What went wrong?",
  info: "Info",
  success: "Success",
  warning: "Warning",
  danger: "Error",
  online: "Online",
  away: "Away",
  offline: "Offline",
  moreAvatars: (count) => `${count} more`,
  moreSelected: "more selected",
  better: "Better",
  worse: "Worse",
  why: "Why?",
  confidence: "Confidence",
  skipToMain: "Skip to main content",
  optional: "Optional",
  edited: "Edited",
  showPassword: "Show password",
  scheduledRuns: "Scheduled runs",
  scheduleCount: (count) => (count === 1 ? "1 schedule" : `${count} schedules`),
  newSchedule: "New schedule",
  scheduleOn: (name) => `${name} on schedule`,
  paused: "Paused",
  running: "Running…",
  runDone: "Done",
  runFailed: "Failed",
  runSkipped: "Skipped",
  nextRun: (relative) => `Next ${relative}`,
  lastRunAt: (result, relative) => `${result} ${relative}`,
  relativeIn: (amount, unit) => (amount <= 0 ? "any moment" : `in ${amount} ${RELATIVE_UNIT[unit]}`),
  relativeAgo: (amount, unit) => (amount <= 0 ? "just now" : `${amount} ${RELATIVE_UNIT[unit]} ago`),
  terminal: "Terminal",
  copyCommand: "Copy command",
  copyOutput: "Copy output",
  showAllLines: (count) => `Show all ${count} lines`,
  showLess: "Show less",
  queued: "Queued",
  stopped: "Stopped",
  exitCode: (code) => `Exit ${code}`,
  sourceCount: (count) => `${count} ${count === 1 ? "source" : "sources"}`,
  missingSourceCount: (count) => `${count} missing`,
  webSearchSummary: (queries, sources) =>
    `Searched ${queries} ${queries === 1 ? "query" : "queries"} · Read ${sources} ${sources === 1 ? "source" : "sources"}`,
  knowledgeSources: "Knowledge sources",
  noSources: "No sources yet",
  addSource: "Add source",
  uploadFiles: "Upload files",
  addWebsite: "Add a website",
  connectFolder: "Connect a folder",
  allFoldersConnected: "All folders connected",
  fileTooLarge: (limit) => `Larger than ${limit}`,
  fileTypeNotAccepted: "This file type isn't accepted",
  websiteUrl: "Website address",
  add: "Add",
  invalidUrl: "Enter a web address, like example.com/docs",
  sourceExists: (address) => `${address} is already a source`,
  indexing: "Indexing…",
  ready: "Ready",
  sourceFile: "File",
  sourceWebsite: "Website",
  sourceFolder: "Folder",
  pageCount: (count) => `${count} ${count === 1 ? "page" : "pages"}`,
  fileCount: (count) => `${count} ${count === 1 ? "file" : "files"}`,
  indexingCount: (count) => `${count} indexing`,
  failedCount: (count) => `${count} failed`,
  runNearCap: "Near cap",
  runPausedAtCap: "Paused at cap",
  runCapRaised: (cap) => `Cap raised to ${cap}`,
  runPausesAt: (percent) => `Pauses at ${percent}%`,
  useThisOne: "Use this one",
  attemptPicked: "Picked",
  attemptFirst: "First",
  otherAttempts: (count) => `${count} other ${count === 1 ? "attempt" : "attempts"}`,
  discard: "Discard",
  undo: "Undo",
  toolConnections: "Tools and connections",
  reconnect: "Reconnect",
  disconnect: "Disconnect",
  testing: "Testing",
  connected: "Connected",
  disconnected: "Disconnected",
  permissionOff: "Off",
  permissionAllow: "Allow",
  testPassed: (name) => `${name}: test passed`,
  testFailed: (name, reason) => (reason ? `${name}: test failed. ${reason}` : `${name}: test failed`),
  reconnected: (name) => `${name}: reconnected`,
  permissionChanged: (tool, permission) => `${tool}: ${permission}`,
  testAll: "Test all",
  testingCount: (count) => `Testing ${count} ${count === 1 ? "connection" : "connections"}`,
  healthyCount: (ok, total) => `${ok} of ${total} healthy`,
  connectTool: "Connect a tool",
  justConnected: "Just connected",
  permissionOffHint: "Agent can't use it",
  permissionAskHint: "Agent asks first",
  permissionAllowHint: "Agent uses it freely",
  permissionGroup: (name) => `${name} permission`,
  fileModified: "Modified",
  fileAdded: "Added",
  fileDeleted: "Deleted",
  folderHasChanges: "Contains changes",
  filterFiles: "Filter files",
  onlyChanged: "Only changed",
  clearFilter: "Clear filter",
  filesChanged: (count) => `${count} ${count === 1 ? "file" : "files"} changed`,
  filesMatch: (count) =>
    count === 0 ? "No file matches" : `${count} ${count === 1 ? "file matches" : "files match"}`,
  onlyChangedState: (on) => (on ? "Showing changed files only" : "Showing all files"),
  anomalyWhatHappened: "What happened",
  anomalyLikelyCause: "Likely cause",
  anomalyNoCause: "No likely cause yet",
  anomalyEvidence: "Evidence",
  anomalyRuledOut: "Checked and ruled out",
  anomalyReviewFix: "Review fix",
  anomalyNotTheCause: "Not the cause",
  anomalyStatus: (status) => `${status.charAt(0).toUpperCase()}${status.slice(1)}`,
  anomalySeverity: (severity) => `${severity.charAt(0).toUpperCase()}${severity.slice(1)} severity`,
  anomalyConfidence: (confidence) => `${confidence.charAt(0).toUpperCase()}${confidence.slice(1)} confidence`,
  anomalyVerdict: (verdict) => (verdict === "ruled-out" ? "Ruled out" : "Unverified"),
  anomalyDeadline: "Deadline",
  anomalyConsidered: (agent) => (agent ? `What ${agent} considered` : "What was considered"),
  anomalyConsideredCount: (likely, ruledOut, unverified) =>
    [
      likely ? `${likely} likely` : null,
      ruledOut ? `${ruledOut} ruled out` : null,
      unverified ? `${unverified} not checked` : null,
    ]
      .filter(Boolean)
      .join(" · "),
  anomalyEvidenceSpan: (minutes) => {
    const hours = Math.floor(minutes / 60);
    const rest = Math.round(minutes % 60);
    const span = hours ? (rest ? `${hours} h ${rest} min` : `${hours} h`) : `${rest} min`;
    return `${span} from first to last event, oldest first`;
  },
  anomalyBackedBy: "Backed by evidence",
  anomalyCheckNow: "Check now",
  failureGroup: (group) => (group === "attention" ? "Needs a look" : group === "known" ? "Known" : "Fixed"),
  failureNeedLook: (count) => `${count} ${count === 1 ? "needs" : "need"} a look`,
  failureBack: (fixedAt) => (fixedAt ? `Fixed ${fixedAt}, back this period` : "Back this period"),
  failureFact: (fact) =>
    fact === "runs" ? "Failed runs" : fact === "agents" ? "Agents" : fact === "firstSeen" ? "First seen" : "Last seen",
  failureChartRead: (last, since, ratio) => {
    const when = since ? `since ${since}` : "in the last period";
    const versus =
      ratio >= 2
        ? `over ${Math.floor(ratio)} times the average`
        : ratio > 1.2
          ? "above the average"
          : ratio < 0.8
            ? "below the average"
            : "about the average";
    return `${last} ${when}, ${versus}`;
  },
  failureAverage: (average) => `Average ${average}`,
  failurePrevious: (time) => {
    const span = time?.replace(/^last\s+/i, "");
    return span && span !== time ? `Previous ${span}` : "Previous period";
  },
  failureRecentRuns: "Recent runs",
  failureRecentRunsFor: (count, cause) => `${count} most recent failed ${count === 1 ? "run" : "runs"} for ${cause}`,
};

const KitLabelsContext = createContext<KitLabels>(DEFAULT_KIT_LABELS);

export interface KitLabelsProviderProps {
  /** Only the keys you want to change; the rest stay English (or the outer provider's). */
  labels: Partial<KitLabels>;
  children: ReactNode;
}

export function KitLabelsProvider({ labels, children }: KitLabelsProviderProps) {
  const outer = useContext(KitLabelsContext);
  const value = useMemo(() => ({ ...outer, ...labels }), [outer, labels]);
  return <KitLabelsContext.Provider value={value}>{children}</KitLabelsContext.Provider>;
}

/** The labels in effect here: English defaults merged with every KitLabelsProvider above. */
export function useKitLabels(): KitLabels {
  return useContext(KitLabelsContext);
}
