import type { ComponentPropsWithoutRef, Ref } from "react";
import type { FileUploadItem } from "../FileUpload/FileUpload.types";
import type { PickerModel } from "../ModelPicker/ModelPicker.types";

/** Ask / Edit / Plan in the composer toolbar. The placeholder and Send's name follow it. */
export type ChatComposerMode = "ask" | "edit" | "plan";

/**
 * A file in the composer: kit FileUpload's item (status uploading | done | error). Shown as a quiet
 * tray chip with the name and progress as text; an error chip has a Retry beside it.
 */
export type ChatAttachment = FileUploadItem;

/** A "/" command. Picking one puts a token at the start of the field. */
export interface ChatCommand {
  id: string;
  /** Command text without the slash, like "summarize". */
  label: string;
  /** What it does, at the row's end. */
  hint?: string;
}

/** What an "@" mention points at. */
export type ChatMentionKind = "file" | "person" | "tool";

/** An "@" mention. Picking one puts a token at the start of the field. */
export interface ChatMention {
  id: string;
  label: string;
  kind: ChatMentionKind;
}

/** A picked "/" command or "@" mention, sent with the message. */
export interface ChatToken {
  id: string;
  label: string;
  trigger: "/" | "@";
  kind?: ChatMentionKind;
}

/** Everything the composer sends beside the text. */
export interface ChatSendDetails {
  attachments: ChatAttachment[];
  tokens: ChatToken[];
  mode?: ChatComposerMode;
  model?: string;
}

/** What the next message is about, shown as a chip in the composer. */
export interface ChatContext {
  /** Short text, like "MRR movements · Last 3 months". */
  label: string;
  /** When set, the chip is removable and this runs when its X is pressed. */
  onRemove?: () => void;
}

/** Form attributes the kit sets itself (or replaces with its own prop). */
type ChatComposerOwnedKeys = "children" | "onSubmit" | "defaultValue" | "onChange";

/** `ref`, `className` and other attributes land on the root `<form>`. */
export interface ChatComposerProps extends Omit<ComponentPropsWithoutRef<"form">, ChatComposerOwnedKeys> {
  /** Files in the composer. Shown as tray chips at the top of the sheet; Send waits while any is uploading. */
  attachments?: ChatAttachment[];
  /** Files picked, pasted or dropped. Turns on the attach button and the drop zone. The app uploads them. */
  onAttach?: (files: File[]) => void;
  onAttachmentRemove?: (id: string) => void;
  onAttachmentRetry?: (id: string) => void;
  /** Passed to the file picker, like "image/*,.pdf". */
  accept?: string;
  /** Controlled mode. Setting mode, defaultMode, modes or onModeChange shows the Mode menu. */
  mode?: ChatComposerMode;
  defaultMode?: ChatComposerMode;
  onModeChange?: (mode: ChatComposerMode) => void;
  /** Which modes to offer, in order. Default all three. */
  modes?: ChatComposerMode[];
  /** Models for the model menu (kit ModelPicker sm ghost). */
  models?: PickerModel[];
  model?: string;
  onModelChange?: (id: string) => void;
  /** Shows a mic that dictates into the field, only where the browser has speech recognition. */
  dictation?: boolean;
  /** "/" opens this list. */
  commands?: ChatCommand[];
  /** "@" opens this list. */
  mentions?: ChatMention[];
  /** What the next message is about: a tray chip in the sheet; the field is described by it. */
  context?: ChatContext;
  /** Visible label above the sheet; it names the field instead of the placeholder. */
  composerLabel?: string;
  /** Ask-mode placeholder. Default "How can we help you?". Edit and Plan have their own. */
  placeholder?: string;
  /** Send look. Default "solid" (the view's one solid primary); "soft" when another solid primary shares the view. */
  sendAppearance?: "solid" | "soft";
  /** The agent is working. With onStop: the field reads "Working…", the controls rest and Send becomes Stop. */
  isThinking?: boolean;
  onStop?: () => void;
  disabled?: boolean;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** The text, plus done attachments, picked tokens, mode (when the Mode menu shows) and model. */
  onSend?: (message: string, details: ChatSendDetails) => void;
  className?: string;
  ref?: Ref<HTMLFormElement>;
}
