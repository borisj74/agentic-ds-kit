"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { Check, CircleDashed, FileText, Mic, Paperclip, RotateCw, Square, TriangleAlert, User, Wrench } from "lucide-react";
import { AgentPlan } from "../AgentPlan";
import { Button } from "../Button";
import { DropdownMenu } from "../DropdownMenu";
import { IconButton } from "../IconButton";
import { Input } from "../Input";
import { LineChart } from "../LineChart";
import { LinkList } from "../LinkList";
import { ListView } from "../ListView";
import { Meter } from "../Meter";
import { ModelPicker } from "../ModelPicker";
import { SegmentedControl } from "../SegmentedControl";
import { Scorecard } from "../Scorecard";
import { Skeleton } from "../Skeleton";
import { Spinner } from "../Spinner";
import { Table } from "../Table";
import { Tag } from "../Tag";
import { Textarea } from "../Textarea";
import { Tooltip } from "../Tooltip";
import { ThinkingAnimation } from "../ThinkingAnimation";
import { ShimmerText } from "../ShimmerText";
import type {
  ChatAttachment,
  ChatComposerMode,
  ChatError,
  ChatMentionKind,
  ChatPart,
  ChatProps,
  ChatStep,
  ChatSuggestion,
  ChatToken,
} from "./Chat.types";
import { cx } from "../shared/cx";
import styles from "./Chat.module.css";
import motion from "../shared/motion.module.css";
import { useExit } from "../shared/useExit";
import { matchOptions, triggerListKeys, triggerOptionId, triggerQuery, TriggerList, type TriggerOption } from "../shared/mentionList";
import { useDictation, useLevel } from "./dictation";
import { useKitLabels } from "../shared/labels";
import { nisthaAttr } from "../shared/inspect";
import { arrivalProps, arrivalSpan, glideToFoot, useArrivalGlide, useArrivals, useStatusChanges } from "../shared/useArrivals";
import { ICON_STROKE } from "../../lib/icon";

export type {
  ChatAttachment,
  ChatCommand,
  ChatComposerMode,
  ChatMention,
  ChatMentionKind,
  ChatSendDetails,
  ChatToken,
  ChatContext,
  ChatError,
  ChatMessage,
  ChatMessageRole,
  ChatMessageStatus,
  ChatMenuItem,
  ChatMetric,
  ChatPart,
  ChatProps,
  ChatRadius,
  ChatRecent,
  ChatStep,
  ChatStepStatus,
  ChatSuggestion,
  ChatSuggestionLayout,
} from "./Chat.types";

/** "0.8s" from milliseconds; undefined when there is no time. */
export function formatStepDuration(ms: number | undefined): string | undefined {
  if (ms === undefined || !Number.isFinite(ms) || ms < 0) return undefined;
  return `${(ms / 1000).toFixed(1)}s`;
}

/** Sum of the step times, or undefined when no step has one. */
export function totalStepDuration(steps: ChatStep[]): string | undefined {
  const timed = steps.filter((step) => step.durationMs !== undefined && Number.isFinite(step.durationMs));
  if (timed.length === 0) return undefined;
  return formatStepDuration(timed.reduce((sum, step) => sum + (step.durationMs ?? 0), 0));
}

interface StreamChunk {
  id: number;
  from: number;
  to: number;
}

/** Words per chunk that get their own stagger; the rest of a big chunk arrives with the last one. */
const STREAM_STAGGER_CAP = 8;
/** Chunks still drawn as animated spans; older ones fold back into the plain text before them. */
const STREAM_CHUNKS_KEPT = 12;

/**
 * Text that streams in: the part already shown stays one plain text node; words that arrive in a
 * render fade in out of a light blur, 40ms apart within that chunk (capped), so the stagger follows
 * the real stream, not a timeline. When streaming ends the spans fold back into plain text.
 */
function StreamedText({ text, streaming }: { text: string; streaming: boolean }) {
  const [seen, setSeen] = useState<{ text: string; chunks: StreamChunk[]; next: number }>({
    text,
    chunks: [],
    next: 0,
  });
  if (seen.text !== text) {
    if (streaming && text.startsWith(seen.text)) {
      const chunks = [...seen.chunks, { id: seen.next, from: seen.text.length, to: text.length }].slice(-STREAM_CHUNKS_KEPT);
      setSeen({ text, chunks, next: seen.next + 1 });
    } else {
      setSeen({ text, chunks: [], next: seen.next });
    }
  }
  const chunks = streaming && seen.text === text ? seen.chunks : [];
  if (chunks.length === 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, chunks[0].from)}
      {chunks.map((chunk) => {
        let word = 0;
        return (
          <span key={chunk.id}>
            {text
              .slice(chunk.from, chunk.to)
              .split(/(\s+)/)
              .map((part, index) =>
                part === "" || /^\s+$/.test(part) ? (
                  part
                ) : (
                  <span
                    key={index}
                    className={styles.streamWord}
                    style={{ "--stream-word": Math.min(word++, STREAM_STAGGER_CAP) } as CSSProperties}
                  >
                    {part}
                  </span>
                ),
              )}
          </span>
        );
      })}
    </>
  );
}

function StepList({ steps }: { steps: ChatStep[] }) {
  return (
    <ol className={styles.steps}>
      {steps.map((step, index) => (
        <li
          key={`${step.label}-${index}`}
          className={cx(styles.step, step.status === "active" && styles.stepActive, step.status === "pending" && styles.stepPending)}
          aria-current={step.status === "active" ? "step" : undefined}
        >
          <span className={styles.stepIcon}>
            {step.status === "done" ? (
              <span className={styles.stepDone}>
                <Check size={12} strokeWidth={ICON_STROKE} aria-hidden="true" />
              </span>
            ) : step.status === "active" ? (
              <span aria-hidden="true" className={styles.stepSpinner}>
                <Spinner size="sm" />
              </span>
            ) : (
              <CircleDashed size={16} strokeWidth={ICON_STROKE} aria-hidden="true" />
            )}
          </span>
          <span className={styles.stepLabel}>
            {/* The step the agent works on now shimmers slowly (kit ShimmerText); still under reduced motion. */}
            {step.status === "active" ? (
              <ShimmerText speed="slow" className={styles.stepShimmer}>
                {step.label}
              </ShimmerText>
            ) : (
              step.label
            )}
            {/* Status in words too, not only the icon. */}
            <span className={styles.visuallyHidden}>{` (${step.status === "done" ? "done" : step.status === "active" ? "in progress" : "waiting"})`}</span>
          </span>
          {formatStepDuration(step.durationMs) ? (
            <span className={styles.stepTime}>{formatStepDuration(step.durationMs)}</span>
          ) : null}
        </li>
      ))}
    </ol>
  );
}

function StepSummary({ steps }: { steps: ChatStep[] }) {
  const labels = useKitLabels();
  const [open, setOpen] = useState(false);
  const listId = useId();
  return (
    <div className={styles.stepSummary}>
      <Button
        type="button"
        appearance="ghost"
        mode="neutral"
        size="sm"
        iconStart="Check"
        iconEnd={open ? "ChevronDown" : "ChevronRight"}
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((value) => !value)}
      >
        {labels.chatSteps(steps.length, totalStepDuration(steps))}
      </Button>
      <div id={listId} hidden={!open} className={styles.stepPanel}>
        {open ? <StepList steps={steps} /> : null}
      </div>
    </div>
  );
}

function ErrorPart({ error }: { error: ChatError }) {
  const labels = useKitLabels();
  return (
    <div className={styles.error} role="alert">
      <div className={styles.errorHead}>
        <TriangleAlert size={16} strokeWidth={ICON_STROKE} className={styles.errorIcon} aria-hidden="true" />
        <span className={styles.errorTitle}>{error.title}</span>
      </div>
      {error.description ? <p className={styles.errorText}>{error.description}</p> : null}
      {error.onRetry || error.onCopyDetails ? (
        <div className={styles.errorActions}>
          {error.onCopyDetails ? (
            <Button type="button" appearance="ghost" mode="neutral" size="sm" iconStart="Copy" onClick={error.onCopyDetails}>
              {labels.chatCopyDetails}
            </Button>
          ) : null}
          {error.onRetry ? (
            <Button type="button" appearance="outline" mode="neutral" size="sm" iconStart="RotateCcw" onClick={error.onRetry}>
              {labels.retry}
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function Part({
  part,
  disabled,
  onFollowup,
  planRef,
}: {
  part: ChatPart;
  disabled: boolean;
  onFollowup: (text: string) => void;
  planRef?: (element: HTMLElement | null) => void;
}) {
  switch (part.type) {
    case "plan":
      // In the thread a plan folds after 3 steps, keeps its footer in reach and links its approvals.
      return <AgentPlan maxVisibleSteps={3} stickyFooter approvalLinks {...part.plan} ref={planRef} className={styles.plan} />;
    case "metrics":
      return (
        <div className={styles.metrics}>
          {part.items.map((item, index) => (
            <Scorecard
              key={`${item.label}-${index}`}
              size="sm"
              label={item.label}
              value={item.value}
              delta={item.delta}
              trend={item.trend}
            />
          ))}
        </div>
      );
    case "table":
      return (
        <Table
          className={styles.table}
          size="sm"
          columns={part.columns}
          rows={part.rows}
          footer={part.footer}
          caption={part.caption}
        />
      );
    case "chart":
      // Chat draws the title and range row, so the chart has no card of its own and the plot shares
      // the text edge. The figure is named by the same words.
      return (
        <div className={styles.chartPart}>
          <p className={styles.chartHead} aria-hidden="true">
            <span className={styles.chartTitle}>{part.label}</span>
            {part.range ? <span className={styles.chartRange}>{part.range}</span> : null}
          </p>
          <LineChart
            className={styles.chart}
            variant="area"
            aria-label={part.range ? `${part.label}, ${part.range}` : part.label}
            data={part.data}
            height={128}
            highlightLast
            showTable={false}
          />
        </div>
      );
    case "sources":
      return (
        <p className={styles.sources}>
          <FileText size={12} strokeWidth={ICON_STROKE} className={cx(styles.sourcesIcon, styles.metaIcon)} aria-hidden="true" />
          {part.label}
        </p>
      );
    case "followups":
      return (
        <div className={styles.followups}>
          {part.items.map((item) => (
            <Button
              key={item}
              type="button"
              appearance="outline"
              mode="neutral"
              size="sm"
              shape="pill"
              disabled={disabled}
              onClick={() => onFollowup(item)}
            >
              {item}
            </Button>
          ))}
        </div>
      );
    default:
      return null;
  }
}

const DEFAULT_PLACEHOLDER = "How can we help you?";
const LOADING_PLACEHOLDER = "Available when your data loads";

function isRich(suggestion: string | ChatSuggestion): suggestion is ChatSuggestion {
  return typeof suggestion !== "string";
}

const ALL_MODES: ChatComposerMode[] = ["ask", "edit", "plan"];
const MENTION_ICON: Record<ChatMentionKind, typeof FileText> = { file: FileText, person: User, tool: Wrench };
const TRIGGER_LIMIT = 6;

/**
 * One file in the composer: a kit Tag with the name (extension included) and progress as text. An
 * error chip has a danger dot and a ghost Retry beside it. A chip that arrives after the first render
 * rises in (motion .riseIn); a removed chip plays the shared exit first, then the remove runs.
 */
function AttachmentChip({
  file,
  arrived,
  onRemove,
  onRetry,
}: {
  file: ChatAttachment;
  arrived: boolean;
  onRemove?: (id: string) => void;
  onRetry?: (id: string) => void;
}) {
  const labels = useKitLabels();
  const [present, setPresent] = useState(true);
  const { rendered, exiting } = useExit(present);
  const removed = useRef(false);
  useEffect(() => {
    if (rendered || removed.current) return;
    removed.current = true;
    onRemove?.(file.id);
  }, [rendered, onRemove, file.id]);
  const failed = file.status === "error";
  const percent = Math.round(Math.min(100, Math.max(0, file.progress ?? 0)));
  const text = file.status === "uploading" ? `${file.name} · ${percent}%` : file.name;
  return (
    <li className={cx(styles.attachment, arrived && motion.riseIn, exiting && motion.exit)}>
      <Tag
        size="sm"
        dot={failed ? "danger" : undefined}
        removable={Boolean(onRemove)}
        onRemove={() => setPresent(false)}
      >
        {text}
      </Tag>
      {failed && onRetry ? (
        <IconButton icon={RotateCw} ariaLabel={labels.retryFile(file.name)} appearance="ghost" mode="neutral" size="sm" onClick={() => onRetry(file.id)} />
      ) : null}
    </li>
  );
}

/** The live mic level while recording: kit Meter sm, fed by the mic stream (motion only). */
function DictationLevel({ stream, label }: { stream: MediaStream | null; label: string }) {
  const level = useLevel(stream);
  if (!stream) return null;
  return (
    <span className={styles.level} aria-hidden="true">
      <Meter value={level} size="sm" label={label} />
    </span>
  );
}

export function Chat({
  title = "Assistant",
  status,
  messages = [],
  suggestions = [],
  suggestionLayout = "list",
  context,
  placeholder,
  emptyState = "Start a conversation.",
  greeting,
  intro,
  summary,
  composerLabel,
  recent,
  recentEmptyLabel,
  loading = false,
  isThinking = false,
  thinkingSteps,
  onStop,
  disabled = false,
  value,
  defaultValue = "",
  onValueChange,
  onSend,
  sendAppearance = "solid",
  onClose,
  closeLabel = "Close",
  menuItems = [],
  menuLabel = "More",
  radius = "lg",
  embedded = false,
  attachments,
  onAttach,
  onAttachmentRemove,
  onAttachmentRetry,
  accept,
  mode,
  defaultMode,
  onModeChange,
  modes,
  models,
  model,
  onModelChange,
  dictation = false,
  commands,
  mentions,
  className,
  ref,
  ...rest
}: ChatProps) {
  const labels = useKitLabels();
  const [internalValue, setInternalValue] = useState(defaultValue);
  const threadRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<HTMLFormElement>(null);
  // A send from the top composer moves the composer to the foot; focus follows it.
  const refocusAtFoot = useRef(false);
  const inputId = useId();
  const contextId = useId();
  const draft = value ?? internalValue;
  const showStop = isThinking && Boolean(onStop);
  // While data loads the composer is off; nothing can be asked yet.
  const locked = disabled || loading;
  // The placeholder prop wins; otherwise a thread with messages asks for a follow-up.
  const composerPlaceholder =
    placeholder ?? (loading ? LOADING_PLACEHOLDER : messages.length > 0 ? labels.chatFollowupPlaceholder : DEFAULT_PLACEHOLDER);
  // The upgraded composer (toolbar, chips, tokens, a growing Textarea) turns on with any of its
  // props. Without them the composer is the one-line Input it always was.
  const showModes = Boolean(mode || defaultMode || modes || onModeChange);
  const rich = Boolean(
    onAttach || attachments || showModes || models || dictation || commands?.length || mentions?.length,
  );
  const modeList = modes && modes.length > 0 ? modes : ALL_MODES;
  const [internalMode, setInternalMode] = useState<ChatComposerMode>(defaultMode ?? modeList[0]);
  const currentMode = mode ?? internalMode;
  const [tokens, setTokens] = useState<ChatToken[]>([]);
  const [announcement, setAnnouncement] = useState("");
  const [dragging, setDragging] = useState(false);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const files = attachments ?? [];
  const uploading = files.some((file) => file.status === "uploading");
  const readyFiles = files.filter((file) => file.status === "done");
  const modeName = (item: ChatComposerMode) => (item === "ask" ? labels.modeAsk : item === "edit" ? labels.edit : labels.modePlan);
  const sendName = !showModes || currentMode === "ask" ? labels.send : currentMode === "edit" ? labels.sendEdit : labels.sendPlan;
  const modePlaceholder =
    !showModes || currentMode === "ask"
      ? composerPlaceholder
      : currentMode === "edit"
        ? labels.composerEditPlaceholder
        : labels.composerPlanPlaceholder;
  // A streaming answer already shows the work; no second thinking row under it.
  const streamingLast = messages.length > 0 && messages[messages.length - 1].status === "streaming";

  const richSuggestions = suggestions.filter(isRich);
  const plainSuggestions = suggestions.filter((item): item is string => !isRich(item));
  const isEmpty = messages.length === 0 && !isThinking;
  const grid = suggestionLayout === "grid";
  const guided = isEmpty && Boolean(greeting || intro || summary || recent || richSuggestions.length > 0 || loading);
  // A labelled composer leads the guided empty state, above the suggestions.
  const composerTop = guided && Boolean(composerLabel);

  // Messages that arrive after the first render open their height, so the thread glides.
  const arrived = useArrivals(messages.map((message, index) => String(message.id ?? index)));
  useArrivalGlide(threadRef, arrived);

  // The thread follows the newest message: a snap on the first render and with reduced motion, a
  // glide over the enter tokens after that, then again once arriving messages finish opening. Text streaming into
  // the last message is followed only while the reader is near the foot.
  const lastLength = messages[messages.length - 1]?.content?.length ?? 0;
  const followed = useRef<{ count: number } | null>(null);
  useEffect(() => {
    const thread = threadRef.current;
    if (!thread) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const before = followed.current;
    followed.current = { count: messages.length };
    if (!before || reduce) {
      thread.scrollTop = thread.scrollHeight;
      return;
    }
    const nearFoot = thread.scrollHeight - thread.scrollTop - thread.clientHeight < thread.clientHeight / 2;
    if (before.count === messages.length && !nearFoot) return;
    const follow = () => glideToFoot(thread);
    follow();
    const settle = window.setTimeout(follow, arrivalSpan(thread, arrived.size));
    return () => window.clearTimeout(settle);
  }, [isThinking, messages.length, thinkingSteps?.length, lastLength, arrived]);

  // The newest plan still waiting for Accept: while its footer is out of the thread's view, a chip
  // above the composer says so and scrolls to it.
  const waitingPlanKey = (() => {
    let key: string | null = null;
    messages.forEach((message, messageIndex) => {
      if (message.role === "user") return;
      message.parts?.forEach((part, partIndex) => {
        if (part.type !== "plan") return;
        const plan = part.plan;
        if ((plan.status ?? "draft") === "draft" && plan.onAccept && plan.steps.length > 0 && !plan.collapsed) {
          key = `${message.id ?? messageIndex}-${partIndex}`;
        }
      });
    });
    return key;
  })();
  const [waitingPlan, setWaitingPlan] = useState<HTMLElement | null>(null);
  const [planAway, setPlanAway] = useState<"up" | "down" | null>(null);

  useEffect(() => {
    const thread = threadRef.current;
    const footer = waitingPlan?.querySelector<HTMLElement>("[data-plan-footer]");
    if (!waitingPlanKey || !thread || !footer || typeof IntersectionObserver === "undefined") {
      setPlanAway(null);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setPlanAway(null);
        else setPlanAway(entry.boundingClientRect.top < (entry.rootBounds?.top ?? 0) ? "up" : "down");
      },
      { root: thread, threshold: 0 },
    );
    observer.observe(footer);
    return () => observer.disconnect();
  }, [waitingPlan, waitingPlanKey]);

  function jumpToPlan() {
    const footer = waitingPlan?.querySelector<HTMLElement>("[data-plan-footer]");
    const thread = threadRef.current;
    if (!footer || !thread) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    // Scroll the thread only, so the page around the Chat stays put: the footer's foot meets the thread's.
    const by = footer.getBoundingClientRect().bottom - thread.getBoundingClientRect().bottom;
    thread.scrollBy({ top: by, behavior: reduce ? "auto" : "smooth" });
    footer.querySelector<HTMLElement>("[data-plan-accept]")?.focus({ preventScroll: true });
  }

  useEffect(() => {
    if (composerTop || !refocusAtFoot.current) return;
    refocusAtFoot.current = false;
    const form = composerRef.current;
    const target =
      form?.querySelector<HTMLElement>("textarea:not(:disabled), input:not(:disabled):not([type=file])") ??
      form?.querySelector<HTMLElement>("button:not(:disabled)");
    target?.focus();
  }, [composerTop]);

  function updateDraft(nextValue: string) {
    if (value === undefined) setInternalValue(nextValue);
    onValueChange?.(nextValue);
  }

  function sendMessage(message = draft) {
    const nextMessage = message.trim();
    const extras = rich && (tokens.length > 0 || readyFiles.length > 0);
    if ((!nextMessage && !extras) || locked || uploading) return;
    if (composerTop) refocusAtFoot.current = true;
    onSend?.(nextMessage, {
      attachments: readyFiles,
      tokens,
      mode: showModes ? currentMode : undefined,
      model,
    });
    updateDraft("");
    setTokens([]);
  }

  // Upgraded composer: what's being typed after "/" or "@" opens that list. The caret is read on
  // each edit; a draft changed from outside (value) counts from its end. Escape or blur dismisses
  // the list until the draft changes again.
  const [caretAt, setCaretAt] = useState<{ draft: string; caret: number } | null>(null);
  const [dismissed, setDismissed] = useState<string | null>(null);
  const caret = caretAt && caretAt.draft === draft ? caretAt.caret : draft.length;
  const trigger = (() => {
    if (!rich || dismissed === draft) return null;
    const slash = commands?.length ? triggerQuery(draft, caret, "/") : null;
    const at = mentions?.length ? triggerQuery(draft, caret, "@") : null;
    if (slash && (!at || slash.start > at.start)) return { char: "/" as const, ...slash };
    return at ? { char: "@" as const, ...at } : null;
  })();
  const triggerKey = trigger ? `${trigger.char}${trigger.start}:${trigger.query}` : "";
  const [activeAt, setActiveAt] = useState({ key: "", index: 0 });
  const activeOption = activeAt.key === triggerKey ? activeAt.index : 0;
  const setActiveOption = (index: number) => setActiveAt({ key: triggerKey, index });
  const closeTrigger = () => setDismissed(draft);

  const triggerItems: { option: TriggerOption; token: ChatToken }[] = !trigger
    ? []
    : trigger.char === "/"
      ? matchOptions(commands ?? [], trigger.query)
          .slice(0, TRIGGER_LIMIT)
          .map((command) => ({
            option: { id: command.id, label: `/${command.label}`, meta: command.hint },
            token: { id: command.id, label: command.label, trigger: "/" },
          }))
      : matchOptions(mentions ?? [], trigger.query)
          .slice(0, TRIGGER_LIMIT)
          .map((mention) => {
            const Icon = MENTION_ICON[mention.kind];
            return {
              option: {
                id: mention.id,
                label: mention.label,
                leading: <Icon size={16} strokeWidth={ICON_STROKE} aria-hidden="true" className={styles.optionIcon} />,
              },
              token: { id: mention.id, label: mention.label, trigger: "@", kind: mention.kind },
            };
          });
  const listOpen = triggerItems.length > 0;
  const activeIndex = Math.min(activeOption, Math.max(triggerItems.length - 1, 0));

  function pickOption(index: number) {
    const item = triggerItems[index];
    if (!trigger || !item) return;
    const before = draft.slice(0, trigger.start);
    const after = draft.slice(trigger.start + 1 + trigger.query.length);
    updateDraft(before.endsWith(" ") && after.startsWith(" ") ? before + after.slice(1) : before + after);
    setTokens((list) =>
      list.some((token) => token.id === item.token.id && token.trigger === item.token.trigger) ? list : [...list, item.token],
    );
    setCaretAt(null);
    fieldRef.current?.focus({ preventScroll: true });
  }

  function removeToken(index: number) {
    setTokens((list) => list.filter((_, at) => at !== index));
    fieldRef.current?.focus({ preventScroll: true });
  }

  function changeMode(next: string) {
    const nextMode = next as ChatComposerMode;
    if (mode === undefined) setInternalMode(nextMode);
    onModeChange?.(nextMode);
    setAnnouncement(labels.composerModeChanged(modeName(nextMode)));
  }

  function attach(list: FileList | File[] | null | undefined) {
    const picked = list ? Array.from(list) : [];
    if (picked.length > 0 && onAttach && !locked) onAttach(picked);
  }

  // The field starts at one line and grows to its max height (CSS), then scrolls.
  useEffect(() => {
    const field = fieldRef.current;
    if (!field) return;
    field.style.height = "auto";
    field.style.height = `${field.scrollHeight}px`;
  }, [draft, rich]);

  // A chip that turns to error is announced once (a chip that arrives failed is not a change).
  const statusChanges = useStatusChanges(files.map((file) => [file.id, file.status] as const));
  const [seenChanges, setSeenChanges] = useState(statusChanges);
  if (seenChanges !== statusChanges) {
    setSeenChanges(statusChanges);
    const failed = files.find((file) => statusChanges.has(file.id) && file.status === "error");
    if (failed) setAnnouncement(labels.composerAttachFailed(failed.name));
  }
  const fileArrivals = useArrivals(files.map((file) => file.id));

  const draftRef = useRef(draft);
  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);
  const dictate = useDictation(dictation, {
    onText: (text) => {
      const current = draftRef.current;
      updateDraft(current && !/\s$/.test(current) ? `${current} ${text}` : `${current}${text}`);
    },
    onStart: () => setAnnouncement(labels.dictationStarted),
    onStop: () => setAnnouncement(labels.dictationStopped),
  });

  // The model chip truncates in a tight toolbar; only then does the kit Tooltip show the full name.
  // The button's accessible name always carries it (ModelPicker's label). While the menu is open
  // the Tooltip steps aside, so the name doesn't show twice.
  const currentModel = models?.find((item) => item.id === model);
  const modelRef = useRef<HTMLDivElement>(null);
  const [modelCut, setModelCut] = useState(false);
  const [modelOpen, setModelOpen] = useState(false);
  useEffect(() => {
    const picker = modelRef.current;
    const button = picker?.querySelector("button");
    if (!picker || !button) return;
    const measure = () =>
      setModelCut([...button.querySelectorAll("span")].some((span) => span.scrollWidth > span.clientWidth + 1));
    measure();
    const expanded =
      typeof MutationObserver === "undefined"
        ? null
        : new MutationObserver(() => setModelOpen(button.getAttribute("aria-expanded") === "true"));
    expanded?.observe(button, { attributes: true, attributeFilter: ["aria-expanded"] });
    const resized = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    resized?.observe(button);
    return () => {
      expanded?.disconnect();
      resized?.disconnect();
    };
  }, [currentModel?.name]);

  // Send turns into Stop (and back) with a short crossfade, only on a live change.
  const sendSwap = useStatusChanges([["send", showStop ? "stop" : "send"]]).has("send");

  const contextBlock = context ? (
    <div className={cx(styles.context, guided && styles.contextGuided)}>
      <span id={contextId} className={styles.visuallyHidden}>
        {labels.chatContext(context.label)}
      </span>
      <Tag size="sm" removable={Boolean(context.onRemove)} onRemove={() => context.onRemove?.()}>
        {context.label}
      </Tag>
    </div>
  ) : null;


  const suggestionBlock =
    loading ? (
      <div className={styles.group}>
        <p className={cx(styles.groupLabel, grid && styles.groupLabelGrid)} aria-hidden="true">{labels.chatSuggested}</p>
        <div className={grid ? styles.suggestionGrid : styles.loadingRows}>
          {Array.from({ length: Math.max(richSuggestions.length, grid ? 4 : 3) }, (_, index) => (
            <Skeleton
              key={index}
              shape="rect"
              height={grid ? "var(--control-height-md)" : "var(--space-12)"}
              label={index === 0 ? undefined : ""}
            />
          ))}
        </div>
      </div>
    ) : richSuggestions.length > 0 ? (
      <div className={styles.group}>
        <p className={cx(styles.groupLabel, grid && styles.groupLabelGrid)} aria-hidden="true">{labels.chatSuggested}</p>
        {grid ? (
          <div className={styles.suggestionGrid} role="group" aria-label={labels.suggestedPrompts}>
            {richSuggestions.map((suggestion, index) => (
              <Button
                key={`${suggestion.label}-${index}`}
                type="button"
                appearance="outline"
                mode="neutral"
                size="sm"
                block
                iconStart={suggestion.icon}
                disabled={locked}
                onClick={() => sendMessage(suggestion.label)}
              >
                {suggestion.label}
              </Button>
            ))}
          </div>
        ) : (
        <LinkList
          label={labels.suggestedPrompts}
          items={richSuggestions.map((suggestion, index) => ({
            id: `${suggestion.label}-${index}`,
            label: suggestion.label,
            description: suggestion.hint,
            icon: suggestion.icon,
            onClick: () => sendMessage(suggestion.label),
          }))}
        />
        )}
      </div>
    ) : null;

  const planJumpBlock =
    planAway && !composerTop ? (
      <div className={styles.planJump}>
        <Button
          type="button"
          appearance="outline"
          mode="neutral"
          size="sm"
          shape="pill"
          iconEnd={planAway === "up" ? "ArrowUp" : "ArrowDown"}
          onClick={jumpToPlan}
        >
          {labels.chatPlanWaiting}
        </Button>
      </div>
    ) : null;

  const labelBlock = composerLabel ? (
    <label htmlFor={inputId} className={styles.composerLabel}>
      {composerLabel}
    </label>
  ) : null;

  const composer = rich ? (
    <form
      ref={composerRef}
      className={cx(styles.composer, styles.composerRich, composerTop && styles.composerTop)}
      onSubmit={(event) => {
        event.preventDefault();
        if (showStop) return;
        sendMessage();
      }}
      onDragEnter={(event) => {
        if (onAttach && !locked && event.dataTransfer.types.includes("Files")) setDragging(true);
      }}
      onDragOver={(event) => {
        if (onAttach && !locked && event.dataTransfer.types.includes("Files")) event.preventDefault();
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={(event) => {
        if (!onAttach) return;
        event.preventDefault();
        setDragging(false);
        attach(event.dataTransfer.files);
      }}
    >
      {planJumpBlock}
      {labelBlock}
      {files.length > 0 ? (
        <ul className={styles.attachments} aria-label={labels.files}>
          {files.map((file) => (
            <AttachmentChip
              key={file.id}
              file={file}
              arrived={fileArrivals.has(file.id)}
              onRemove={onAttachmentRemove}
              onRetry={onAttachmentRetry}
            />
          ))}
        </ul>
      ) : null}
      <div className={styles.field}>
        {listOpen ? (
          <TriggerList
            id={listId}
            label={trigger?.char === "/" ? labels.composerCommands : labels.composerMentions}
            options={triggerItems.map((item) => item.option)}
            active={activeIndex}
            onActiveChange={setActiveOption}
            onPick={pickOption}
          />
        ) : null}
        {tokens.length > 0 ? (
          <div className={styles.tokens}>
            {tokens.map((token, index) => (
              <Tag key={`${token.trigger}${token.id}`} size="sm" removable onRemove={() => removeToken(index)}>
                {`${token.trigger}${token.label}`}
              </Tag>
            ))}
          </div>
        ) : null}
        <Textarea
          ref={fieldRef}
          id={inputId}
          rows={1}
          className={styles.composerField}
          value={draft}
          placeholder={showStop ? labels.chatWorking : modePlaceholder}
          aria-label={composerLabel ? undefined : modePlaceholder}
          describedBy={context ? contextId : undefined}
          disabled={locked || showStop}
          onChange={(next) => {
            setCaretAt({ draft: next, caret: fieldRef.current?.selectionStart ?? next.length });
            updateDraft(next);
          }}
          onSelect={(event) => setCaretAt({ draft: event.currentTarget.value, caret: event.currentTarget.selectionStart })}
          onBlur={closeTrigger}
          onPaste={(event) => {
            if (!onAttach || event.clipboardData.files.length === 0) return;
            event.preventDefault();
            attach(event.clipboardData.files);
          }}
          onKeyDown={(event) => {
            if (
              listOpen &&
              triggerListKeys(event, {
                count: triggerItems.length,
                active: activeIndex,
                setActive: setActiveOption,
                pick: pickOption,
                close: closeTrigger,
              })
            ) {
              return;
            }
            const field = event.currentTarget;
            if (event.key === "Backspace" && tokens.length > 0 && field.selectionStart === 0 && field.selectionEnd === 0) {
              event.preventDefault();
              removeToken(tokens.length - 1);
              return;
            }
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              if (!showStop) sendMessage();
            }
          }}
          role={commands?.length || mentions?.length ? "combobox" : undefined}
          aria-autocomplete={commands?.length || mentions?.length ? "list" : undefined}
          aria-expanded={commands?.length || mentions?.length ? listOpen : undefined}
          aria-controls={listOpen ? listId : undefined}
          aria-activedescendant={listOpen ? triggerOptionId(listId, triggerItems[activeIndex].option.id) : undefined}
        />
      </div>
      <div className={styles.toolbar}>
        <div className={styles.tools}>
          {onAttach ? (
            <Tooltip content={labels.composerAttach}>
              <IconButton
                icon={Paperclip}
                ariaLabel={labels.composerAttach}
                appearance="ghost"
                mode="neutral"
                size="sm"
                disabled={locked}
                onClick={() => fileInputRef.current?.click()}
              />
            </Tooltip>
          ) : null}
          {showModes ? (
            <SegmentedControl
              size="sm"
              ariaLabel={labels.composerMode}
              items={modeList.map((item) => ({ value: item, label: modeName(item) }))}
              value={currentMode}
              onChange={changeMode}
              disabled={locked}
            />
          ) : null}
          {models ? (
            <Tooltip content={currentModel?.name ?? ""} disabled={!modelCut || modelOpen} className={styles.model}>
              <ModelPicker
                ref={modelRef}
                size="sm"
                hideLabel
                label={currentModel ? `Model: ${currentModel.name}` : undefined}
                models={models}
                value={model}
                onValueChange={onModelChange}
                className={styles.modelPicker}
              />
            </Tooltip>
          ) : null}
        </div>
        <div className={styles.tools}>
          {dictate.supported ? (
            dictate.recording ? (
              <>
                <DictationLevel stream={dictate.stream} label={labels.dictate} />
                <IconButton
                  icon={Square}
                  ariaLabel={labels.dictationStop}
                  appearance="outline"
                  mode="neutral"
                  size="sm"
                  onClick={dictate.stop}
                />
              </>
            ) : (
              <Tooltip content={labels.dictate}>
                <IconButton
                  icon={Mic}
                  ariaLabel={labels.dictate}
                  appearance="ghost"
                  mode="neutral"
                  size="sm"
                  disabled={locked || showStop}
                  onClick={dictate.start}
                />
              </Tooltip>
            )
          ) : null}
          <span key={showStop ? "stop" : "send"} className={cx(styles.sendSlot, sendSwap && motion.fadeIn)}>
            {showStop ? (
              <Button type="button" appearance="outline" mode="neutral" size="sm" iconStart="Square" onClick={onStop}>
                {labels.chatStop}
              </Button>
            ) : (
              <Button
                type="submit"
                appearance={sendAppearance}
                mode="primary"
                size="sm"
                ariaLabel={sendName}
                disabled={locked || uploading || (!draft.trim() && tokens.length === 0 && readyFiles.length === 0)}
                iconStart="Send"
              />
            )}
          </span>
        </div>
      </div>
      {dragging ? (
        <div className={styles.dropZone} aria-hidden="true">
          {labels.composerDrop}
        </div>
      ) : null}
      <p className={styles.visuallyHidden} role="status" aria-live="polite">
        {announcement}
      </p>
      {onAttach ? (
        <input
          ref={fileInputRef}
          type="file"
          hidden
          multiple
          accept={accept}
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => {
            attach(event.target.files);
            event.target.value = "";
          }}
        />
      ) : null}
    </form>
  ) : (
    <form
      ref={composerRef}
      className={cx(styles.composer, composerTop && styles.composerTop)}
      onSubmit={(event) => {
        event.preventDefault();
        if (showStop) return;
        sendMessage();
      }}
    >
      {planJumpBlock}
      {labelBlock}
      <Input
        id={inputId}
        value={draft}
        placeholder={showStop ? labels.chatWorking : composerPlaceholder}
        ariaLabel={composerLabel ? undefined : composerPlaceholder}
        describedBy={context ? contextId : undefined}
        disabled={locked || showStop}
        onChange={updateDraft}
      />
      {showStop ? (
        <Button type="button" appearance="outline" mode="neutral" size="md" iconStart="Square" onClick={onStop}>
    {labels.chatStop}
        </Button>
      ) : (
        <Button
    type="submit"
    appearance={sendAppearance}
    mode="primary"
    size="md"
    ariaLabel={labels.send}
    disabled={locked || !draft.trim()}
    iconStart="Send"
        />
      )}
    </form>
  );

  return (
    <section
      {...rest} {...nisthaAttr("chat", rest)}
      ref={ref}
      className={cx(styles.panel, radius === "none" && styles.radiusNone, embedded && styles.embedded, className)}
      aria-label={title}
      aria-busy={loading || undefined}
    >
      {embedded ? null : (
        <header className={styles.header}>
          <span className={styles.identity}>
            <span className={styles.title}>{title}</span>
            {status ? (
              <span className={styles.status}>
                <span className={styles.statusDot} aria-hidden="true" />
                {status}
              </span>
            ) : null}
          </span>
          <div className={styles.headerActions}>
            {menuItems.length > 0 ? (
              <DropdownMenu
                ariaLabel={menuLabel}
                iconStart="MoreHorizontal"
                appearance="ghost" mode="neutral"
                size="sm"
                align="end"
                groups={[
                  {
                    items: menuItems.map((item, index) => ({
                      id: item.id ?? `${item.label}-${index}`,
                      label: item.label,
                      danger: item.tone === "danger",
                    })),
                  },
                ]}
                onSelect={(id) => {
                  const item = menuItems.find((entry, index) => (entry.id ?? `${entry.label}-${index}`) === id);
                  item?.onSelect?.();
                }}
              />
            ) : null}
            {onClose ? (
              <Button type="button" appearance="ghost" mode="neutral" size="sm" iconStart="X" ariaLabel={closeLabel} onClick={onClose} />
            ) : null}
          </div>
        </header>
      )}

      <div
        ref={threadRef}
        className={cx(styles.thread, guided && styles.threadGuided)}
        role="log"
        aria-label={labels.conversation}
        aria-live="polite"
        aria-busy={isThinking || messages.some((message) => message.status === "streaming")}
      >
        {isEmpty && !guided ? <p className={styles.empty}>{emptyState}</p> : null}
        {guided ? (
          <div className={styles.guided}>
            {greeting || intro || summary ? (
              <div className={styles.greetingBlock}>
                {greeting ? <p className={styles.greeting}>{greeting}</p> : null}
                {intro ? <p className={styles.intro}>{intro}</p> : null}
                {summary ? <p className={styles.summary}>{summary}</p> : null}
              </div>
            ) : null}
            {contextBlock}
            {composerTop ? (
              <div className={styles.composerGroup}>
                {composer}
                {suggestionBlock}
              </div>
            ) : (
              suggestionBlock
            )}
            {recent ? (
              <div className={cx(styles.group, styles.recent)}>
                <p className={styles.groupLabel} aria-hidden="true">{labels.chatRecent}</p>
                {recent.length > 0 ? (
                  <ListView
                    label={labels.chatRecent}
                    size="sm"
                    interaction="drill"
                    truncate="both"
                    items={recent.map((item, index) => ({
                      id: item.id ?? `${item.label}-${index}`,
                      primary: item.label,
                      meta: item.meta,
                      icon: "Clock",
                    }))}
                    onOpen={(id) => {
                      const item = recent.find((entry, index) => (entry.id ?? `${entry.label}-${index}`) === id);
                      if (!item) return;
                      // Like a suggestion: with no onSelect, a recent sends its question again.
                      if (item.onSelect) item.onSelect();
                      else sendMessage(item.label);
                    }}
                  />
                ) : recentEmptyLabel ? (
                  <p className={styles.intro}>{recentEmptyLabel}</p>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}
        {messages.map((message, index) => {
          const isUser = message.role === "user";
          const streaming = message.status === "streaming";
          return (
            <article
              key={message.id ?? index}
              className={`${styles.message} ${isUser ? styles.messageUser : styles.messageAssistant}`}
              {...arrivalProps(arrived, String(message.id ?? index))}
              aria-busy={streaming || undefined}
            >
              <div className={cx(styles.body, !isUser && styles.bodyAssistant)}>
                {!isUser && message.steps && message.steps.length > 0 ? <StepSummary steps={message.steps} /> : null}
                {message.content ? (
                  <p className={cx(styles.copy, isUser && styles.bubble)}>
                    {isUser ? message.content : <StreamedText text={message.content} streaming={streaming} />}
                    {streaming ? <span className={styles.caret} aria-hidden="true" /> : null}
                  </p>
                ) : null}
                {!isUser && message.parts
                  ? message.parts.map((part, partIndex) => (
                      <div
                        key={`${part.type}-${partIndex}`}
                        className={styles.part}
                        style={{ "--part-index": partIndex } as CSSProperties}
                      >
                        <Part
                          part={part}
                          disabled={disabled || isThinking}
                          onFollowup={sendMessage}
                          planRef={waitingPlanKey === `${message.id ?? index}-${partIndex}` ? setWaitingPlan : undefined}
                        />
                      </div>
                    ))
                  : null}
                {streaming ? <Skeleton shape="rect" height={80} label="" /> : null}
                {!isUser && message.status === "error" && message.error ? <ErrorPart error={message.error} /> : null}
                {message.timestamp ? <span className={styles.timestamp}>{message.timestamp}</span> : null}
              </div>
            </article>
          );
        })}
        {isThinking && !streamingLast ? (
          <div className={`${styles.message} ${styles.messageAssistant}`}>
            {thinkingSteps && thinkingSteps.length > 0 ? (
              <div className={cx(styles.body, styles.bodyAssistant)}>
                <div className={styles.stepCard}>
                  <StepList steps={thinkingSteps} />
                </div>
              </div>
            ) : (
              <ThinkingAnimation label="Thinking" size="md" />
            )}
          </div>
        ) : null}
      </div>

      {plainSuggestions.length > 0 ? (
        <div className={styles.suggestions} aria-label={labels.suggestedPrompts}>
          {plainSuggestions.map((suggestion) => (
            <Button
              key={suggestion}
              type="button"
              appearance="ghost" mode="neutral"
              size="sm"
              disabled={locked}
              onClick={() => sendMessage(suggestion)}
            >
              {suggestion}
            </Button>
          ))}
        </div>
      ) : null}

      {guided ? null : contextBlock}

      {composerTop ? null : composer}
    </section>
  );
}
