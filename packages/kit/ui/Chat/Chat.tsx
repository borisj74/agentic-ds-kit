"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { Check, CircleDashed, FileText, TriangleAlert } from "lucide-react";
import { AgentPlan } from "../AgentPlan";
import { Alert } from "../Alert";
import { Button } from "../Button";
import { DropdownMenu } from "../DropdownMenu";
import { Input } from "../Input";
import { LineChart } from "../LineChart";
import { LinkList } from "../LinkList";
import { ListView } from "../ListView";
import { ChatComposer } from "../ChatComposer";
import { ChatComposerBridge } from "../ChatComposer/bridge";
import { Scorecard } from "../Scorecard";
import { Skeleton } from "../Skeleton";
import { Spinner } from "../Spinner";
import { Table } from "../Table";
import { Tag } from "../Tag";
import { ThinkingAnimation } from "../ThinkingAnimation";
import { ShimmerText } from "../ShimmerText";
import type {
  ChatError,
  ChatPart,
  ChatProps,
  ChatStep,
  ChatSuggestion,
} from "./Chat.types";
import { cx } from "../shared/cx";
import styles from "./Chat.module.css";
import { useKitLabels } from "../shared/labels";
import { nisthaAttr } from "../shared/inspect";
import { arrivalProps, arrivalSpan, glideToFoot, useArrivalGlide, useArrivals } from "../shared/useArrivals";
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
  ChatFigure,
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
    case "card":
      // Caller content: a kit Card the app composed (e.g. an answer with a BarList and its query).
      return <>{part.card}</>;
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
  figures,
  notice,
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
  readingColumn = false,
  headerTone = "default",
  assistantMark = false,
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
  // The upgraded composer is kit ChatComposer; Chat's suggestions send through it (bridge), so they
  // carry its tokens, files, mode and model like a typed message.
  const composerSend = useRef<((message: string) => void) | null>(null);
  // A streaming answer already shows the work; no second thinking row under it.
  const streamingLast = messages.length > 0 && messages[messages.length - 1].status === "streaming";

  const richSuggestions = suggestions.filter(isRich);
  const plainSuggestions = suggestions.filter((item): item is string => !isRich(item));
  const isEmpty = messages.length === 0 && !isThinking;
  const grid = suggestionLayout === "grid";
  const shownFigures = figures && figures.length > 0 && !loading ? figures : undefined;
  const hasFigures = Boolean(shownFigures);
  const guided = isEmpty && Boolean(greeting || intro || summary || hasFigures || recent || richSuggestions.length > 0 || loading);
  // The notice is about what can be answered now; it waits until the data has loaded.
  const shownNotice = guided && !loading ? notice : undefined;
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
    if (rich && composerSend.current) {
      composerSend.current(message);
      return;
    }
    const nextMessage = message.trim();
    if (!nextMessage || locked) return;
    if (composerTop) refocusAtFoot.current = true;
    onSend?.(nextMessage, { attachments: [], tokens: [], mode: undefined, model });
    updateDraft("");
  }

  // With the upgraded composer the context is a tray chip inside ChatComposer.
  const contextBlock = context && !rich ? (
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
    <div className={cx(styles.composer, styles.composerRich, composerTop && styles.composerTop)}>
      {planJumpBlock}
      <ChatComposerBridge.Provider value={composerSend}>
        <ChatComposer
          ref={composerRef}
          attachments={attachments}
          onAttach={onAttach}
          onAttachmentRemove={onAttachmentRemove}
          onAttachmentRetry={onAttachmentRetry}
          accept={accept}
          mode={mode}
          defaultMode={defaultMode}
          onModeChange={onModeChange}
          modes={modes}
          models={models}
          model={model}
          onModelChange={onModelChange}
          dictation={dictation}
          commands={commands}
          mentions={mentions}
          context={context}
          composerLabel={composerLabel}
          placeholder={composerPlaceholder}
          sendAppearance={sendAppearance}
          isThinking={isThinking}
          onStop={onStop}
          disabled={locked}
          value={draft}
          onValueChange={updateDraft}
          onSend={(text, details) => {
            if (composerTop) refocusAtFoot.current = true;
            onSend?.(text, details);
          }}
        />
      </ChatComposerBridge.Provider>
    </div>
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
      className={cx(
        styles.panel,
        radius === "none" && styles.radiusNone,
        embedded && styles.embedded,
        readingColumn && styles.readingColumn,
        className,
      )}
      aria-label={title}
      aria-busy={loading || undefined}
    >
      {embedded ? null : (
        <header className={cx(styles.header, headerTone === "brand" && styles.headerBrand)}>
          <span className={styles.identity}>
            <span className={styles.title}>{title}</span>
            {status ? (
              <span className={styles.status}>
                {headerTone === "brand" ? null : <span className={styles.statusDot} aria-hidden="true" />}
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
            {greeting || intro || summary || hasFigures ? (
              <div className={styles.greetingBlock}>
                {greeting ? <p className={styles.greeting}>{greeting}</p> : null}
                {intro ? <p className={styles.intro}>{intro}</p> : null}
                {shownFigures ? (
                  <dl className={styles.figures}>
                    {shownFigures.map((figure, index) => (
                      <div key={`${figure.label}-${index}`} className={styles.figure}>
                        <dt className={styles.figureLabel}>{figure.label}</dt>
                        <dd className={styles.figureValue}>{figure.value}</dd>
                        {figure.note ? <dd className={styles.figureNote}>{figure.note}</dd> : null}
                      </div>
                    ))}
                  </dl>
                ) : summary ? (
                  <p className={styles.summary}>{summary}</p>
                ) : null}
              </div>
            ) : null}
            {shownNotice ? <Alert {...shownNotice} className={cx(styles.notice, shownNotice.className)} /> : null}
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
              {!isUser && assistantMark ? <span className={styles.assistantMark} aria-hidden="true" /> : null}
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
            {assistantMark ? <span className={styles.assistantMark} aria-hidden="true" /> : null}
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
