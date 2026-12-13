import type { ReactNode } from "react";
import type { DocumentPreviewBox } from "../DocumentPreview/DocumentPreview.types";
import type { SettingsPreferencesUser, SettingsPreferencesWorkspace } from "../SettingsPreferencesScreen/SettingsPreferencesScreen.types";

export type ReviewQueuePriority = "high" | "medium" | "low";

/**
 * How close the item is to its deadline, and its queue group. overdue or soon (under an hour) count
 * as urgent and group as Due within an hour; ok is Later today; week is This week.
 */
export type ReviewQueueDue = "overdue" | "soon" | "ok" | "week";

/** Where a value sits on the page, in percent of the page (0 to 100). page is 1-based, default 1. */
export interface ReviewQueueRegion extends DocumentPreviewBox {
  page?: number;
}

/** One value the agent read from the document. */
export interface ReviewQueueField {
  id: string;
  /** Like "Invoice total". */
  label: string;
  value: string;
  /** 0 to 100. Under 70 is flagged Low confidence. */
  confidence: number;
  /** Its highlight on the page. No highlight when left out. */
  region?: ReviewQueueRegion;
}

/** What stops approval until it is fixed, with an optional suggested fix. */
export interface ReviewQueueIssue {
  /** Like "PO-7782 not found". */
  title: string;
  body?: string;
  /** The field the issue is about. Editing that field also resolves it. */
  fieldId?: string;
  /** One-click fix: writes value into fieldId, like "Use PO-7728". */
  fix?: { label: string; fieldId: string; value: string };
  /** Where to check it, like "Open in NetSuite". */
  link?: { label: string; href: string };
}

export interface ReviewQueueContextLine {
  id: string;
  /** history: what happened before (History icon). ai: the agent's note (Sparkles icon). */
  kind: "history" | "ai";
  text: string;
}

export interface ReviewQueueDocument {
  /** Like "INV-20418.pdf". */
  fileName: string;
  pageCount?: number;
  /** An image of the page. */
  src?: string;
  alt?: string;
  /**
   * The page drawn as React when there is no src, laid out in percent of the page (position
   * absolute) so the field regions land on its values. The sample items pass a printed invoice.
   * With neither src nor page, the screen draws each field at its region.
   */
  page?: ReactNode;
}

export interface ReviewQueueItem {
  id: string;
  /** Like "Acme Corp · INV-20418". */
  title: string;
  /** Like "AP intake". */
  workflow: string;
  /** Why it waits for a person, like "PO not found". */
  reason: string;
  priority: ReviewQueuePriority;
  /** Shown as given, like "18m left" or "Overdue". */
  timeLeft: string;
  due: ReviewQueueDue;
  /** Counts in Mine. */
  assignedToMe?: boolean;
  /** Like "run_8f2c". */
  runId: string;
  /** Shown as given after "Received", like "09:14". */
  receivedAt: string;
  document: ReviewQueueDocument;
  fields: ReviewQueueField[];
  issue?: ReviewQueueIssue;
  context?: ReviewQueueContextLine[];
}

/** Someone the item can be reassigned to. */
export interface ReviewQueuePerson {
  id: string;
  name: string;
  src?: string;
  initials?: string;
  /** Items they have open now. */
  open: number;
  availability: "online" | "away" | "offline";
}

/** App nav brand: same shape as SettingsPreferencesScreen's workspace. */
export type ReviewQueueWorkspace = SettingsPreferencesWorkspace;

/** Account row at the foot of the app nav: same shape as SettingsPreferencesScreen's user. */
export type ReviewQueueUser = SettingsPreferencesUser;

export type ReviewQueueDestination = "overview" | "agents" | "runs" | "review" | "workflows" | "tools";

export interface ReviewQueueScreenProps {
  /** Waiting items, most urgent first. Sample items when omitted. */
  items?: ReviewQueueItem[];
  /** Controlled open item. Uncontrolled (the first item) when left out. */
  selectedId?: string;
  /** (id) => void. A queue row was opened, or J / K moved to it. */
  onSelect?: (id: string) => void;
  /** (id, { comment }) => void. Approve & post, or A. */
  onApprove?: (id: string, detail: { comment: string }) => void;
  /** (id, { comment }) => void. Reject (after its AlertDialog), or R. */
  onReject?: (id: string, detail: { comment: string }) => void;
  /** (id, personId | "auto") => void. Reassign's people picker. */
  onReassign?: (id: string, personId: string) => void;
  /** (ids) => void. Approve N high-confidence, after its AlertDialog. */
  onApproveBulk?: (ids: string[]) => void;
  /** (itemId, fieldId, value) => void. A field edit or a suggested fix. */
  onFieldChange?: (itemId: string, fieldId: string, value: string) => void;
  /** Reassign's people. Sample team when omitted. */
  people?: ReviewQueuePerson[];
  /** Shown in the summary line, like "1m 42s". Left out of the line when omitted. */
  medianHandleTime?: string;
  /** App nav brand. Example workspace when omitted. */
  workspace?: ReviewQueueWorkspace;
  /** Account row at the foot of the app nav. Example person when omitted. */
  user?: ReviewQueueUser;
  /** (destination) => void. App nav rows. */
  onNavigate?: (destination: ReviewQueueDestination) => void;
  /** Skeletons in all three columns. */
  loading?: boolean;
  /** Queue is clear. Also shown when items is []. */
  empty?: boolean;
  /** On the root layout-shell. */
  className?: string;
}
