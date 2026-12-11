"use client";

import { useContext, useEffect, useId, useImperativeHandle, useRef, useState } from "react";
import { FileText, Mic, Paperclip, RotateCw, Square, User, Wrench } from "lucide-react";
import { Button } from "../Button";
import { DropdownMenu } from "../DropdownMenu";
import { IconButton } from "../IconButton";
import { Meter } from "../Meter";
import { ModelPicker } from "../ModelPicker";
import { Tag } from "../Tag";
import { Textarea } from "../Textarea";
import { Tooltip } from "../Tooltip";
import type { ChatAttachment, ChatComposerMode, ChatComposerProps, ChatMentionKind, ChatToken } from "./ChatComposer.types";
import { ChatComposerBridge } from "./bridge";
import { useDictation, useLevel } from "./dictation";
import { cx } from "../shared/cx";
import styles from "./ChatComposer.module.css";
import motion from "../shared/motion.module.css";
import { useExit } from "../shared/useExit";
import { matchOptions, triggerListKeys, triggerOptionId, triggerQuery, TriggerList, type TriggerOption } from "../shared/mentionList";
import { useKitLabels } from "../shared/labels";
import { nisthaAttr } from "../shared/inspect";
import { useArrivals, useStatusChanges } from "../shared/useArrivals";
import { ICON_STROKE } from "../../lib/icon";

export type {
  ChatAttachment,
  ChatCommand,
  ChatComposerMode,
  ChatComposerProps,
  ChatContext,
  ChatMention,
  ChatMentionKind,
  ChatSendDetails,
  ChatToken,
} from "./ChatComposer.types";

const DEFAULT_PLACEHOLDER = "How can we help you?";
const ALL_MODES: ChatComposerMode[] = ["ask", "edit", "plan"];
const MENTION_ICON: Record<ChatMentionKind, typeof FileText> = { file: FileText, person: User, tool: Wrench };
const TRIGGER_LIMIT = 6;

/**
 * One file in the tray: a kit Tag in the quiet tray look, with the name (extension included) and
 * progress as text. An error chip has a danger dot and a ghost Retry beside it. A chip that arrives
 * after the first render rises in; a removed chip plays the shared exit first, then the remove runs.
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
    <li className={cx(styles.item, styles.attachment, arrived && motion.riseIn, exiting && motion.exit)}>
      <Tag
        size="sm"
        className={styles.chip}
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

/**
 * The prompt box on one sheet: tray chips (context, files, tokens) and a bare Textarea on top, one sm
 * toolbar inside (Attach, Mode menu, then model, mic and Send). The sheet keeps its shape while the
 * agent works; only the last control changes, from Send to Stop.
 */
export function ChatComposer({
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
  context,
  composerLabel,
  placeholder,
  sendAppearance = "solid",
  isThinking = false,
  onStop,
  disabled = false,
  value,
  defaultValue = "",
  onValueChange,
  onSend,
  className,
  ref,
  ...rest
}: ChatComposerProps) {
  const labels = useKitLabels();
  const inputId = useId();
  const contextId = useId();
  const listId = useId();
  const modeLabelId = useId();
  const modeTriggerId = useId();
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [internalValue, setInternalValue] = useState(defaultValue);
  const draft = value ?? internalValue;
  // Working: Send is Stop, the field reads "Working…", and the other controls rest until it ends.
  const working = isThinking && Boolean(onStop);

  const showModes = Boolean(mode || defaultMode || modes || onModeChange);
  const modeList = modes && modes.length > 0 ? modes : ALL_MODES;
  const [internalMode, setInternalMode] = useState<ChatComposerMode>(defaultMode ?? modeList[0]);
  const currentMode = mode ?? internalMode;
  const [tokens, setTokens] = useState<ChatToken[]>([]);
  const [announcement, setAnnouncement] = useState("");
  const [dragging, setDragging] = useState(false);
  const files = attachments ?? [];
  const uploading = files.some((file) => file.status === "uploading");
  const readyFiles = files.filter((file) => file.status === "done");
  const modeName = (item: ChatComposerMode) => (item === "ask" ? labels.modeAsk : item === "edit" ? labels.edit : labels.modePlan);
  const sendName = !showModes || currentMode === "ask" ? labels.send : currentMode === "edit" ? labels.sendEdit : labels.sendPlan;
  const askPlaceholder = placeholder ?? DEFAULT_PLACEHOLDER;
  const modePlaceholder =
    !showModes || currentMode === "ask"
      ? askPlaceholder
      : currentMode === "edit"
        ? labels.composerEditPlaceholder
        : labels.composerPlanPlaceholder;

  function updateDraft(nextValue: string) {
    if (value === undefined) setInternalValue(nextValue);
    onValueChange?.(nextValue);
  }

  function sendMessage(message = draft) {
    const nextMessage = message.trim();
    const extras = tokens.length > 0 || readyFiles.length > 0;
    if ((!nextMessage && !extras) || disabled || uploading) return;
    onSend?.(nextMessage, {
      attachments: readyFiles,
      tokens,
      mode: showModes ? currentMode : undefined,
      model,
    });
    updateDraft("");
    setTokens([]);
  }

  // Chat sends its suggestions through here, so they carry the same tokens, files, mode and model.
  const bridge = useContext(ChatComposerBridge);
  useImperativeHandle(bridge ?? undefined, () => sendMessage);

  // What's being typed after "/" or "@" opens that list. The caret is read on each edit; a draft
  // changed from outside (value) counts from its end. Escape or blur dismisses the list until the
  // draft changes again.
  const [caretAt, setCaretAt] = useState<{ draft: string; caret: number } | null>(null);
  const [dismissed, setDismissed] = useState<string | null>(null);
  const caret = caretAt && caretAt.draft === draft ? caretAt.caret : draft.length;
  const trigger = (() => {
    if (dismissed === draft) return null;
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
  const combobox = Boolean(commands?.length || mentions?.length);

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
    if (!modeList.includes(nextMode)) return;
    if (mode === undefined) setInternalMode(nextMode);
    onModeChange?.(nextMode);
    setAnnouncement(labels.composerModeChanged(modeName(nextMode)));
  }

  function attach(list: FileList | File[] | null | undefined) {
    const picked = list ? Array.from(list) : [];
    if (picked.length > 0 && onAttach && !disabled) onAttach(picked);
  }

  // The field starts at its min height and grows to its max height (CSS), then scrolls.
  useEffect(() => {
    const field = fieldRef.current;
    if (!field) return;
    field.style.height = "auto";
    field.style.height = `${field.scrollHeight}px`;
  }, [draft]);

  // A chip that turns to error is announced once (a chip that arrives failed is not a change).
  const statusChanges = useStatusChanges(files.map((file) => [file.id, file.status] as const));
  const [seenChanges, setSeenChanges] = useState(statusChanges);
  if (seenChanges !== statusChanges) {
    setSeenChanges(statusChanges);
    const failed = files.find((file) => statusChanges.has(file.id) && file.status === "error");
    if (failed) setAnnouncement(labels.composerAttachFailed(failed.name));
  }
  const fileArrivals = useArrivals(files.map((file) => file.id));
  const tokenArrivals = useArrivals(tokens.map((token) => `${token.trigger}${token.id}`));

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

  // The model name truncates in a tight toolbar; only then does the kit Tooltip show it whole. The
  // button's accessible name always carries it (ModelPicker's label). While the menu is open the
  // Tooltip steps aside, so the name doesn't show twice.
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
  const sendSwap = useStatusChanges([["send", working ? "stop" : "send"]]).has("send");
  const hasTray = Boolean(context) || files.length > 0;

  return (
    <form
      {...rest}
      {...nisthaAttr("chatcomposer", rest)}
      ref={ref}
      className={cx(styles.root, className)}
      onSubmit={(event) => {
        event.preventDefault();
        if (working) return;
        sendMessage();
      }}
      onDragEnter={(event) => {
        if (onAttach && !disabled && event.dataTransfer.types.includes("Files")) setDragging(true);
      }}
      onDragOver={(event) => {
        if (onAttach && !disabled && event.dataTransfer.types.includes("Files")) event.preventDefault();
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
      {composerLabel ? (
        <label htmlFor={inputId} className={styles.label}>
          {composerLabel}
        </label>
      ) : null}
      <div className={cx(styles.sheet, working && styles.working)}>
        {hasTray ? (
          <ul className={styles.tray} aria-label={files.length > 0 ? labels.files : undefined}>
            {context ? (
              <li className={styles.item}>
                <span id={contextId} className={styles.visuallyHidden}>
                  {labels.chatContext(context.label)}
                </span>
                <Tag size="sm" className={styles.chip} removable={Boolean(context.onRemove)} onRemove={() => context.onRemove?.()}>
                  {context.label}
                </Tag>
              </li>
            ) : null}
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
              {tokens.map((token, index) => {
                const key = `${token.trigger}${token.id}`;
                return (
                  <Tag
                    key={key}
                    size="sm"
                    className={cx(styles.chip, tokenArrivals.has(key) && motion.riseIn)}
                    removable
                    onRemove={() => removeToken(index)}
                  >
                    {`${token.trigger}${token.label}`}
                  </Tag>
                );
              })}
            </div>
          ) : null}
          <Textarea
            ref={fieldRef}
            id={inputId}
            rows={1}
            bare
            className={styles.input}
            value={draft}
            placeholder={working ? labels.chatWorking : modePlaceholder}
            aria-label={composerLabel ? undefined : modePlaceholder}
            describedBy={context ? contextId : undefined}
            disabled={disabled || working}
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
                if (!working) sendMessage();
              }
            }}
            role={combobox ? "combobox" : undefined}
            aria-autocomplete={combobox ? "list" : undefined}
            aria-expanded={combobox ? listOpen : undefined}
            aria-controls={listOpen ? listId : undefined}
            aria-activedescendant={listOpen ? triggerOptionId(listId, triggerItems[activeIndex].option.id) : undefined}
          />
        </div>
        <div className={styles.toolbar}>
          {/* While working these rest (native disabled through the fieldset); only the last control changes. */}
          <fieldset className={styles.tools} disabled={working}>
            {onAttach ? (
              <Tooltip content={labels.composerAttach}>
                <IconButton
                  icon={Paperclip}
                  ariaLabel={labels.composerAttach}
                  appearance="ghost"
                  mode="neutral"
                  size="sm"
                  disabled={disabled || working}
                  onClick={() => fileInputRef.current?.click()}
                />
              </Tooltip>
            ) : null}
            {showModes ? (
              <>
                <span id={modeLabelId} hidden>
                  {labels.composerMode}
                </span>
                <DropdownMenu
                  id={modeTriggerId}
                  triggerStyle="button"
                  appearance="ghost"
                  mode="neutral"
                  size="sm"
                  trigger={modeName(currentMode)}
                  iconEnd="ChevronDown"
                  aria-labelledby={`${modeLabelId} ${modeTriggerId}`}
                  disabled={disabled || working}
                  groups={[
                    {
                      selection: "radio",
                      items: modeList.map((item) => ({ id: item, label: modeName(item), selected: item === currentMode })),
                    },
                  ]}
                  onSelect={changeMode}
                />
              </>
            ) : null}
            {models ? (
              <Tooltip content={currentModel?.name ?? ""} disabled={!modelCut || modelOpen} className={styles.model}>
                <ModelPicker
                  ref={modelRef}
                  size="sm"
                  appearance="ghost"
                  hideLabel
                  label={currentModel ? `Model: ${currentModel.name}` : undefined}
                  models={models}
                  value={model}
                  onValueChange={onModelChange}
                  className={styles.modelPicker}
                />
              </Tooltip>
            ) : null}
          </fieldset>
          <div className={styles.end}>
            {dictate.supported && !working ? (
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
                    disabled={disabled}
                    onClick={dictate.start}
                  />
                </Tooltip>
              )
            ) : null}
            <span key={working ? "stop" : "send"} className={cx(styles.sendSlot, sendSwap && motion.fadeIn)}>
              {working ? (
                <Button type="button" appearance="outline" mode="neutral" size="sm" iconStart="Square" onClick={onStop}>
                  {labels.chatStop}
                </Button>
              ) : (
                <IconButton
                  type="submit"
                  icon="Send"
                  appearance={sendAppearance}
                  mode="primary"
                  size="sm"
                  ariaLabel={sendName}
                  disabled={disabled || uploading || (!draft.trim() && tokens.length === 0 && readyFiles.length === 0)}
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
      </div>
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
  );
}
