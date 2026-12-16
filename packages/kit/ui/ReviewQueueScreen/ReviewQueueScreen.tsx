"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import {
  Bot,
  Check,
  CheckCheck,
  ChevronLeft,
  CircleCheck,
  ClipboardCheck,
  Clock,
  History,
  Keyboard,
  LayoutGrid,
  Menu,
  Shuffle,
  Sparkles,
  TriangleAlert,
  UserRoundPlus,
  X,
} from "lucide-react";
import { Alert } from "../Alert";
import { AlertDialog } from "../AlertDialog";
import { Avatar } from "../Avatar";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { Command } from "../Command";
import { DocumentPreview } from "../DocumentPreview";
import { Drawer } from "../Drawer";
import { Empty } from "../Empty";
import { Field } from "../Field";
import { IconButton } from "../IconButton";
import { Input } from "../Input";
import { Kbd } from "../Kbd";
import { ListView } from "../ListView";
import { Modal } from "../Modal";
import { PageHeader } from "../PageHeader";
import { Popover } from "../Popover";
import { SegmentedControl } from "../SegmentedControl";
import { AppNav, withBadge, type AppNavGroup } from "../shared/appNav";
import { Skeleton } from "../Skeleton";
import { Textarea } from "../Textarea";
import type { BadgeTone } from "../Badge/Badge.types";
import type { ListViewGroup, ListViewItem } from "../ListView/ListView.types";
import { cx } from "../shared/cx";
import { nisthaAttr } from "../shared/inspect";
import {
  SAMPLE_REVIEW_ITEMS,
  SAMPLE_REVIEW_MEDIAN,
  SAMPLE_REVIEW_PEOPLE,
  SAMPLE_REVIEW_USER,
  SAMPLE_REVIEW_WORKSPACE,
} from "./reviewQueue.sample";
import type {
  ReviewQueueDestination,
  ReviewQueueDue,
  ReviewQueueField,
  ReviewQueueItem,
  ReviewQueuePerson,
  ReviewQueuePriority,
  ReviewQueueScreenProps,
} from "./ReviewQueueScreen.types";
import styles from "./ReviewQueueScreen.module.css";

export type {
  ReviewQueueContextLine,
  ReviewQueueDestination,
  ReviewQueueDocument,
  ReviewQueueDue,
  ReviewQueueField,
  ReviewQueueIssue,
  ReviewQueueItem,
  ReviewQueuePerson,
  ReviewQueuePriority,
  ReviewQueueRegion,
  ReviewQueueScreenProps,
  ReviewQueueUser,
  ReviewQueueWorkspace,
} from "./ReviewQueueScreen.types";

/* Below a --grid-breakpoint-* value, read at runtime so the screen follows the token. */
function belowQuery(token: string, fallback: string): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  return `(width < ${value || fallback})`;
}

function useBelow(token: string, fallback: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia(belowQuery(token, fallback));
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia(belowQuery(token, fallback)).matches,
    () => false,
  );
}

const NAV: AppNavGroup[] = [
  { rows: [
    { id: "overview", label: "Overview", icon: LayoutGrid },
    { id: "review", label: "Review", icon: ClipboardCheck },
    { id: "agents-menu", label: "Agents", icon: Bot, items: [
      { id: "agents", label: "All agents" },
      { id: "runs", label: "Runs" },
      { id: "workflows", label: "Workflows" },
      { id: "tools", label: "Tools" },
    ] },
  ] },
];

/** Under this is Low confidence; at or over HIGH (and no issue) counts for Approve N high-confidence. */
const LOW = 70;
const HIGH = 90;

/** The priority word leads the item's meta line; the queue row shows it with ListView's bars. */
const PRIORITY: Record<ReviewQueuePriority, string> = {
  high: "High priority",
  medium: "Medium priority",
  low: "Low priority",
};

/** Red only for time pressure: overdue or under an hour. */
const DUE_TONE: Record<ReviewQueueDue, BadgeTone> = { overdue: "danger", soon: "danger", ok: "neutral", week: "neutral" };

/** Queue groups, by due: overdue and soon are within the hour, ok later today, week this week. */
type DueGroup = "hour" | "today" | "week";
const DUE_GROUP: Record<ReviewQueueDue, DueGroup> = { overdue: "hour", soon: "hour", ok: "today", week: "week" };
const GROUP_LABEL: Record<DueGroup, string> = { hour: "Due within an hour", today: "Later today", week: "This week" };

const AVAILABILITY: Record<ReviewQueuePerson["availability"], string> = {
  online: "Available",
  away: "Away",
  offline: "Offline",
};

const SHORTCUTS: { keys: string[]; what: string }[] = [
  { keys: ["J"], what: "Next item" },
  { keys: ["K"], what: "Previous item" },
  { keys: ["A"], what: "Approve & post" },
  { keys: ["R"], what: "Reject" },
  { keys: ["↑", "↓"], what: "Move in the queue" },
  { keys: ["Enter"], what: "Open the item" },
  { keys: ["Esc"], what: "Close a menu or dialog" },
];

type Filter = "all" | "urgent" | "mine";

const isUrgent = (item: ReviewQueueItem) => item.due === "overdue" || item.due === "soon";

function confidenceWord(confidence: number): string {
  return confidence < LOW ? `${confidence}% · Low confidence` : `${confidence}% confidence`;
}

const TEXT_ENTRY = "input, textarea, select, [contenteditable='true'], [role='dialog']";

/**
 * Screen: a review queue as a whole page. A person checks what an agent read from a document
 * before it posts. An app SideNav (Review active; in a Drawer below --grid-breakpoint-md), a
 * PageHeader with the summary, Shortcuts and Approve N high-confidence, then three columns: the
 * queue (SegmentedControl and a ListView listbox), the DocumentPreview with the values highlighted,
 * and the open item (fields with confidence, the issue and its fix, context, a comment, and Reject,
 * Reassign and Approve & post). Renders its own `<main>`; loading and empty are built in.
 */
export function ReviewQueueScreen({
  items: itemsProp,
  selectedId,
  onSelect,
  onApprove,
  onReject,
  onReassign,
  onApproveBulk,
  onFieldChange,
  people = SAMPLE_REVIEW_PEOPLE,
  medianHandleTime,
  workspace = SAMPLE_REVIEW_WORKSPACE,
  user = SAMPLE_REVIEW_USER,
  onNavigate,
  loading = false,
  empty = false,
  className,
}: ReviewQueueScreenProps) {
  const uid = useId();
  const items = itemsProp ?? SAMPLE_REVIEW_ITEMS;
  const median = medianHandleTime ?? (itemsProp ? undefined : SAMPLE_REVIEW_MEDIAN);

  const narrowNav = useBelow("--grid-breakpoint-md", "64rem");
  const noPreviewColumn = useBelow("--grid-breakpoint-lg", "80rem");
  const oneColumn = useBelow("--grid-breakpoint-sm", "40rem");

  const [navOpen, setNavOpen] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [handled, setHandled] = useState<Set<string>>(() => new Set());
  const [edits, setEdits] = useState<Record<string, Record<string, string>>>({});
  const [resolved, setResolved] = useState<Set<string>>(() => new Set());
  const [comments, setComments] = useState<Record<string, string>>({});
  const [uncontrolled, setUncontrolled] = useState<string | null>(null);
  const [activeField, setActiveField] = useState<string | null>(null);
  const [pane, setPane] = useState<"fields" | "document">("fields");
  const [phoneView, setPhoneView] = useState<"queue" | "item">("queue");
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [confirm, setConfirm] = useState<null | "reject" | "bulk">(null);
  const [reassignOpen, setReassignOpen] = useState(false);
  const [status, setStatus] = useState("");
  const focusField = useRef<string | null>(null);

  const live = items.filter((item) => !handled.has(item.id));
  const clear = empty || live.length === 0;
  const urgent = live.filter(isUrgent);
  const mine = live.filter((item) => item.assignedToMe);
  const visible = filter === "urgent" ? urgent : filter === "mine" ? mine : live;

  const wanted = selectedId ?? uncontrolled;
  const item = live.find((entry) => entry.id === wanted) ?? visible[0] ?? live[0];

  const valueOf = (entry: ReviewQueueItem, field: ReviewQueueField) => edits[entry.id]?.[field.id] ?? field.value;
  const isEdited = (entry: ReviewQueueItem, field: ReviewQueueField) => edits[entry.id]?.[field.id] !== undefined;
  const isBlocked = (entry: ReviewQueueItem) => Boolean(entry.issue) && !resolved.has(entry.id);
  const highConfidence = live.filter((entry) => !entry.issue && entry.fields.every((field) => field.confidence >= HIGH));

  // A region picked in the document moves focus to its field once the fields are on screen.
  useEffect(() => {
    if (!focusField.current || !item) return;
    const input = document.getElementById(`${uid}-${item.id}-${focusField.current}`);
    focusField.current = null;
    input?.focus();
  });

  function go(destination: ReviewQueueDestination) {
    setNavOpen(false);
    onNavigate?.(destination);
  }

  function select(id: string) {
    setUncontrolled(id);
    setActiveField(null);
    onSelect?.(id);
    if (oneColumn) setPhoneView("item");
  }

  function step(delta: number) {
    if (!item || visible.length === 0) return;
    const index = visible.findIndex((entry) => entry.id === item.id);
    const next = visible[Math.min(visible.length - 1, Math.max(0, index + delta))];
    if (next && next.id !== item.id) select(next.id);
  }

  /** Done with an item here: it leaves the queue and the next one opens. */
  function finish(ids: string[], message: string) {
    const index = item ? visible.findIndex((entry) => entry.id === item.id) : -1;
    const rest = visible.filter((entry) => !ids.includes(entry.id));
    setHandled((prev) => new Set([...prev, ...ids]));
    const next = rest[Math.min(Math.max(index, 0), rest.length - 1)];
    if (next) {
      setUncontrolled(next.id);
      onSelect?.(next.id);
    }
    setActiveField(null);
    setStatus(message);
  }

  function setField(entry: ReviewQueueItem, fieldId: string, value: string) {
    setEdits((prev) => ({ ...prev, [entry.id]: { ...prev[entry.id], [fieldId]: value } }));
    if (entry.issue?.fieldId === fieldId) setResolved((prev) => new Set(prev).add(entry.id));
    onFieldChange?.(entry.id, fieldId, value);
  }

  function approve() {
    if (!item || isBlocked(item)) return;
    onApprove?.(item.id, { comment: comments[item.id] ?? "" });
    finish([item.id], `Approved and posted ${item.title}.`);
  }

  function reject() {
    if (!item) return;
    onReject?.(item.id, { comment: comments[item.id] ?? "" });
    finish([item.id], `Rejected ${item.title}.`);
  }

  function approveBulk() {
    const ids = highConfidence.map((entry) => entry.id);
    onApproveBulk?.(ids);
    finish(ids, `Approved and posted ${ids.length} high-confidence items.`);
  }

  function reassign(personId: string) {
    if (!item) return;
    setReassignOpen(false);
    onReassign?.(item.id, personId);
    const person = people.find((entry) => entry.id === personId);
    setStatus(person ? `Reassigned ${item.title} to ${person.name}.` : `Auto-assigned ${item.title}.`);
  }

  function pickRegion(fieldId: string) {
    setActiveField(fieldId);
    focusField.current = fieldId;
    setPane("fields");
  }

  /** J / K / A / R, while focus is in the screen and not in a text field or a dialog. */
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
    if ((event.target as HTMLElement).closest?.(TEXT_ENTRY)) return;
    if (loading || clear || !item) return;
    const key = event.key.toLowerCase();
    if (key === "j") step(1);
    else if (key === "k") step(-1);
    else if (key === "a") approve();
    else if (key === "r") setConfirm("reject");
    else return;
    event.preventDefault();
  }

  const nav = (
    <AppNav
      label="App"
      workspace={workspace}
      groups={withBadge(NAV, "review", !loading && !clear ? String(live.length) : undefined)}
      active="review"
      onNavigate={(id) => go(id as ReviewQueueDestination)}
      user={user}
      inDrawer={narrowNav}
    />
  );

  const summary = loading
    ? undefined
    : clear
      ? "Nothing waits for review"
      : [`${live.length} pending`, `${urgent.length} urgent`, median && !oneColumn ? `median handle time ${median}` : null]
          .filter(Boolean)
          .join(" · ");

  /* ---------- Queue ---------- */

  const rows: ListViewItem[] = visible.map((entry) => ({
    id: entry.id,
    primary: entry.title,
    secondary: entry.reason,
    priority: entry.priority,
    group: DUE_GROUP[entry.due],
    badge: entry.timeLeft,
    badgeTone: DUE_TONE[entry.due],
  }));

  const groups: ListViewGroup[] = (Object.keys(GROUP_LABEL) as DueGroup[]).map((id) => ({
    id,
    label: GROUP_LABEL[id],
    total: String(rows.filter((row) => row.group === id).length),
  }));

  const queue = (
    <section className={styles.queue} aria-labelledby={`${uid}-queue`}>
      <h2 id={`${uid}-queue`} className={styles.srOnly}>
        Queue
      </h2>
      <div className={styles.queueFilter}>
        {loading ? (
          <Skeleton shape="rect" height="var(--space-8)" label="" />
        ) : (
          <SegmentedControl
            ariaLabel="Queue filter"
            size="sm"
            fullWidth
            value={filter}
            onChange={(value) => setFilter(value as Filter)}
            items={[
              { value: "all", label: `All ${live.length}` },
              { value: "urgent", label: `Urgent ${urgent.length}` },
              { value: "mine", label: `Mine ${mine.length}` },
            ]}
          />
        )}
      </div>
      <div className={styles.queueList}>
        {loading ? (
          <Skeleton layout="list" lines={6} label="Loading review queue" />
        ) : (
          <ListView
            label="Review queue"
            items={rows}
            groups={groups}
            size="sm"
            flush
            truncate="secondary"
            selection={oneColumn ? "none" : "single"}
            interaction={oneColumn ? "drill" : "none"}
            selected={item && !oneColumn ? [item.id] : []}
            onSelectedChange={(ids) => {
              if (ids[0]) select(ids[0]);
            }}
            onOpen={select}
            empty={{
              title: filter === "mine" ? "Nothing assigned to you" : "Nothing urgent",
              description: "Switch to All to see the rest of the queue.",
            }}
          />
        )}
      </div>
    </section>
  );

  /* ---------- Document ---------- */

  const preview = (entry: ReviewQueueItem) => (
    <div className={styles.previewSlot}>
      <DocumentPreview
        title={`Document: ${entry.document.fileName}`}
        fileName={entry.document.fileName}
        pageCount={entry.document.pageCount}
        src={entry.document.src}
        alt={entry.document.alt}
        onDownload={() => {
          if (entry.document.src) window.open(entry.document.src, "_blank", "noopener");
        }}
        activeId={activeField}
        onRegionSelect={pickRegion}
        regions={entry.fields
          .filter((field) => field.region)
          .map((field) => {
            // The field with the open issue is the warning; other unedited low ones a softer tint.
            const issue = isBlocked(entry) && entry.issue?.fieldId === field.id;
            const low = field.confidence < LOW && !isEdited(entry, field);
            return {
              id: field.id,
              label: `Show ${field.label} in fields, ${issue ? `issue: ${entry.issue!.title}, ` : ""}${confidenceWord(field.confidence)}`,
              box: field.region!,
              page: field.region!.page,
              tone: issue ? ("issue" as const) : low ? ("low" as const) : ("default" as const),
            };
          })}
      >
        {entry.document.src ? null : (entry.document.page ?? fallbackPage(entry))}
      </DocumentPreview>
    </div>
  );

  /** No image and no page: draw each value at its region on a plain page. The fields carry the text. */
  const fallbackPage = (entry: ReviewQueueItem) => (
      <div className={styles.paper} aria-hidden="true">
        {entry.fields
          .filter((field) => field.region)
          .map((field) => (
            <span
              key={field.id}
              className={styles.paperValue}
              style={{
                left: `${field.region!.x}%`,
                top: `${field.region!.y}%`,
                width: `${field.region!.w}%`,
                height: `${field.region!.h}%`,
              }}
            >
              <span className={styles.paperLabel}>{field.label}</span>
              {valueOf(entry, field)}
            </span>
          ))}
      </div>
  );

  /* ---------- Item ---------- */

  function itemPane(entry: ReviewQueueItem) {
    const priority = PRIORITY[entry.priority];
    const blocked = isBlocked(entry);
    const low = entry.fields.filter((field) => field.confidence < LOW && !isEdited(entry, field)).length;
    // Fields to check first, by what the agent read (not by edits, so a field does not move while typed in).
    const toCheck = (field: ReviewQueueField) => field.confidence < LOW || field.id === entry.issue?.fieldId;
    const fields = [...entry.fields.filter(toCheck), ...entry.fields.filter((field) => !toCheck(field))];
    const position = visible.findIndex((other) => other.id === entry.id) + 1;
    const control = oneColumn ? "lg" : "sm";
    const subjectId = `${uid}-${entry.id}-subject`;
    const approveId = `${uid}-${entry.id}-approve`;
    const rejectId = `${uid}-${entry.id}-reject`;
    const blockedId = `${uid}-${entry.id}-blocked`;
    const issue = entry.issue;

    return (
      <section className={styles.item} aria-labelledby={`${uid}-${entry.id}-title`}>
        <div className={styles.itemHead}>
          {oneColumn ? (
            <div className={styles.back}>
              <Button size="sm" appearance="ghost" mode="neutral" iconStart={ChevronLeft} onClick={() => setPhoneView("queue")}>
                Queue
              </Button>
              {position > 0 ? (
                <span className={styles.counter}>
                  {position} of {visible.length}
                </span>
              ) : null}
            </div>
          ) : null}
          <header className={styles.head}>
            <div className={styles.titleRow}>
              <h2 id={`${uid}-${entry.id}-title`} className={styles.title}>
                {entry.title}
              </h2>
              <span className={styles.due}>
                <Badge size="sm" tone={DUE_TONE[entry.due]} icon={Clock}>
                  {entry.timeLeft}
                </Badge>
              </span>
            </div>
            <span id={subjectId} className={styles.srOnly}>
              {entry.title}
            </span>
            <p className={styles.meta}>
              {priority} · {entry.workflow} · <span className={styles.mono}>{entry.runId}</span> · Received {entry.receivedAt}
            </p>
          </header>

          {noPreviewColumn ? (
            <SegmentedControl
              ariaLabel="Show"
              size="sm"
              fullWidth
              value={pane}
              onChange={(value) => setPane(value as "fields" | "document")}
              items={[
                { value: "fields", label: "Fields" },
                { value: "document", label: "Document" },
              ]}
            />
          ) : null}
        </div>

        <div className={styles.itemScroll}>
          {noPreviewColumn && pane === "document" ? (
            preview(entry)
          ) : (
            <>
              {issue && blocked ? (
                <Alert
                  placement="page"
                  variant="warning"
                  title={issue.title}
                  action={
                    issue.fix
                      ? {
                          label: issue.fix.label,
                          appearance: "outline",
                          onClick: () => setField(entry, issue.fix!.fieldId, issue.fix!.value),
                        }
                      : undefined
                  }
                  secondaryAction={
                    issue.link
                      ? { label: issue.link.label, icon: "ExternalLink", onClick: () => window.open(issue.link!.href, "_blank", "noopener") }
                      : undefined
                  }
                >
                  {issue.body}
                </Alert>
              ) : null}
              {issue && !blocked ? (
                <Alert placement="page" variant="success" title={`Resolved: ${issue.title}`}>
                  {issue.fieldId
                    ? `${entry.fields.find((field) => field.id === issue.fieldId)?.label ?? "The field"} is now ${edits[entry.id]?.[issue.fieldId] ?? ""}.`
                    : undefined}
                </Alert>
              ) : null}

              <section className={styles.fieldGroup} aria-labelledby={`${uid}-${entry.id}-fields`}>
                <div className={styles.fieldsHead}>
                  <h3 id={`${uid}-${entry.id}-fields`} className={styles.fieldsTitle}>
                    Extracted fields
                  </h3>
                  <p className={styles.fieldsCount}>
                    {low > 0 ? `${entry.fields.length} fields · ${low} to check` : `${entry.fields.length} fields`}
                  </p>
                </div>
                <div className={styles.fields}>
                  {fields.map((field) => {
                    const id = `${uid}-${entry.id}-${field.id}`;
                    const edited = isEdited(entry, field);
                    const flagged = field.confidence < LOW && !edited;
                    return (
                      <div key={field.id} className={styles.field}>
                        <Field
                          label={field.label}
                          htmlFor={id}
                          hint={flagged ? `${confidenceWord(field.confidence)}. Check this against the document.` : confidenceWord(field.confidence)}
                          changed={edited}
                        >
                          <Input
                            id={id}
                            size={control}
                            value={valueOf(entry, field)}
                            onChange={(value) => setField(entry, field.id, value)}
                            onFocus={() => setActiveField(field.id)}
                          />
                        </Field>
                        {flagged ? (
                          <span className={styles.confidence}>
                            <Badge size="sm" tone="warning" icon={TriangleAlert} aria-hidden="true">
                              Low confidence
                            </Badge>
                          </span>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </section>

              {entry.context?.length ? (
                <ListView
                  label="Context"
                  size="xs"
                  items={entry.context.map((line) => ({
                    id: line.id,
                    primary: line.text,
                    icon: line.kind === "ai" ? Sparkles : History,
                  }))}
                />
              ) : null}

              <Field label="Comment" htmlFor={`${uid}-${entry.id}-comment`} optional hint="Saved with your decision in the audit log.">
                <Textarea
                  id={`${uid}-${entry.id}-comment`}
                  size={control}
                  rows={2}
                  placeholder="Add a note"
                  value={comments[entry.id] ?? ""}
                  onChange={(value) => setComments((prev) => ({ ...prev, [entry.id]: value }))}
                />
              </Field>
            </>
          )}
        </div>

        <div className={cx(styles.footer, oneColumn && styles.footerCompact)}>
          {oneColumn && blocked ? (
            <span id={blockedId} className={styles.blocked}>
              Resolve 1 issue to approve
            </span>
          ) : null}
          <div className={styles.footerStart}>
            <Button
              id={rejectId}
              size={control}
              appearance="outline"
              mode="danger"
              iconStart={X}
              aria-labelledby={`${rejectId} ${subjectId}`}
              aria-keyshortcuts="R"
              onClick={() => setConfirm("reject")}
            >
              Reject
            </Button>
            <Popover
              label={`Reassign ${entry.title}`}
              title="Reassign"
              open={reassignOpen}
              onOpenChange={setReassignOpen}
              placement="top"
              trigger={
                oneColumn ? (
                  <IconButton
                    icon={UserRoundPlus}
                    ariaLabel={`Reassign ${entry.title}`}
                    size="lg"
                    appearance="outline"
                    mode="neutral"
                  />
                ) : (
                  <Button size="sm" appearance="outline" mode="neutral" iconStart={UserRoundPlus}>
                    Reassign
                  </Button>
                )
              }
            >
              <div className={styles.picker}>
                <Command
                  label="Find a person"
                  placeholder="Search people"
                  empty="No one matches."
                  onSelect={reassign}
                  groups={[
                    {
                      items: [{ id: "auto", label: "Auto-assign", icon: Shuffle, description: "The least busy available person" }],
                    },
                    {
                      heading: "Team",
                      items: people.map((person) => ({
                        id: person.id,
                        label: person.name,
                        icon: (
                          <Avatar
                            name={person.name}
                            src={person.src}
                            initials={person.initials}
                            size="xs"
                            presence={person.availability}
                          />
                        ),
                        description: `${person.open} open · ${AVAILABILITY[person.availability]}`,
                        keywords: [AVAILABILITY[person.availability]],
                      })),
                    },
                  ]}
                />
              </div>
            </Popover>
          </div>
          <div className={styles.footerEnd}>
            {blocked && !oneColumn ? (
              <span id={blockedId} className={styles.blocked}>
                Resolve 1 issue to approve
              </span>
            ) : null}
            <Button
              id={approveId}
              size={control}
              block={oneColumn}
              iconStart={oneColumn ? undefined : Check}
              disabled={blocked}
              aria-labelledby={`${approveId} ${subjectId}`}
              aria-describedby={blocked ? blockedId : undefined}
              aria-keyshortcuts="A"
              onClick={approve}
            >
              Approve & post
            </Button>
          </div>
        </div>
      </section>
    );
  }

  const itemLoading = (
    <section className={styles.item} aria-label="Item">
      <div className={styles.itemScroll}>
        <Skeleton width="60%" size="lg" label="" />
        <Skeleton lines={2} label="" />
        <Skeleton layout="card" lines={6} label="" />
      </div>
    </section>
  );

  /* ---------- Page ---------- */

  let body;
  if (clear && !loading) {
    body = (
      <div className={styles.clear}>
        <Empty
          kind="no-data"
          icon={CircleCheck}
          size="lg"
          title="Queue is clear"
          description="Nothing waits for review. New items show here as agents send them."
        />
      </div>
    );
  } else if (oneColumn) {
    body = (
      <div className={cx(styles.columns, styles.one)}>
        {phoneView === "item" && item && !loading ? itemPane(item) : queue}
      </div>
    );
  } else {
    body = (
      <div className={cx(styles.columns, noPreviewColumn ? styles.two : styles.three)}>
        {queue}
        {noPreviewColumn ? null : (
          <div className={styles.previewColumn}>
            {loading ? <Skeleton shape="rect" width="100%" height="100%" label="" /> : item ? preview(item) : null}
          </div>
        )}
        {loading ? itemLoading : item ? itemPane(item) : null}
      </div>
    );
  }

  const page = (
    <main className={cx("layout-canvas", styles.page)} aria-label="Review queue" aria-busy={loading || undefined}>
      <div className="layout-header">
        <PageHeader
          title="Review queue"
          subtitle={summary}
          actions={
            <>
              {narrowNav ? (
                <IconButton
                  icon={Menu}
                  ariaLabel="Menu"
                  appearance="ghost"
                  mode="neutral"
                  aria-expanded={navOpen}
                  onClick={() => setNavOpen(true)}
                />
              ) : null}
              {/* Key hints only where there is likely a keyboard: not on narrow or touch screens. */}
              {oneColumn ? null : (
                <span className={styles.keyHints}>
                  <Button size="sm" appearance="outline" mode="neutral" iconStart={Keyboard} onClick={() => setShortcutsOpen(true)}>
                    Shortcuts
                  </Button>
                </span>
              )}
              {!loading && !clear && highConfidence.length > 0 ? (
                <Button size="sm" appearance="outline" mode="neutral" iconStart={CheckCheck} onClick={() => setConfirm("bulk")}>
                  {`Approve ${highConfidence.length} high-confidence`}
                </Button>
              ) : null}
            </>
          }
        />
      </div>
      <div className={cx("layout-content", styles.body)}>{body}</div>
      <p className={styles.srOnly} role="status">
        {status}
      </p>
      <Modal
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
        size="sm"
        title="Keyboard shortcuts"
        description="They work while focus is in the queue or the item, not in a text field."
      >
        <dl className={styles.shortcuts}>
          {SHORTCUTS.map((shortcut) => (
            <div key={shortcut.what} className={styles.shortcut}>
              <dt className={styles.keys}>
                {shortcut.keys.map((key) => (
                  <Kbd key={key}>{key}</Kbd>
                ))}
              </dt>
              <dd className={styles.what}>{shortcut.what}</dd>
            </div>
          ))}
        </dl>
      </Modal>
      <AlertDialog
        open={confirm === "reject" && Boolean(item)}
        title={`Reject ${item?.title ?? "this item"}?`}
        description="It goes back to its workflow with your comment, and nothing is posted."
        actionLabel="Reject"
        actionVariant="danger"
        onCancel={() => setConfirm(null)}
        onAction={() => {
          setConfirm(null);
          reject();
        }}
      />
      <AlertDialog
        open={confirm === "bulk"}
        title={`Approve ${highConfidence.length} high-confidence items?`}
        description={`Every field is at ${HIGH}% or more and nothing is open. They post now.`}
        consequences={highConfidence.map((entry) => entry.title)}
        actionLabel={`Approve ${highConfidence.length}`}
        onCancel={() => setConfirm(null)}
        onAction={() => {
          setConfirm(null);
          approveBulk();
        }}
      />
    </main>
  );

  return (
    <div
      {...nisthaAttr("review-queue")}
      className={cx("layout-shell layout-shell--inset layout-shell--viewport", styles.shell, className)}
      onKeyDown={onKeyDown}
    >
      <div className={cx("layout-app", narrowNav && styles.appNarrow)}>
        {narrowNav ? null : nav}
        {page}
      </div>
      {narrowNav ? (
        <Drawer open={navOpen} onClose={() => setNavOpen(false)} side="left" size="sm" title={workspace.name} eyebrow="App">
          {nav}
        </Drawer>
      ) : null}
    </div>
  );
}
