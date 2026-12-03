import type { ComponentPropsWithoutRef, Ref } from "react";

/** file is an uploaded document; site is a website crawled by URL; folder is a connected folder of files. */
export type KnowledgeSourceType = "file" | "site" | "folder";

/** queued waits its turn; indexing is being read in (with progress); ready is in use; failed stopped with an error. */
export type KnowledgeSourceStatus = "queued" | "indexing" | "ready" | "failed";

export interface KnowledgeSource {
  id: string;
  /** File name, site address (example.com/docs) or folder name. */
  name: string;
  type: KnowledgeSourceType;
  status: KnowledgeSourceStatus;
  /** 0 to 100 while indexing. Left out, the bar is indeterminate. */
  progress?: number;
  /** Bytes, for a file. Shown as KB / MB. */
  size?: number;
  /** Pages for a site, files for a folder. */
  count?: number;
  /** Why it failed, in plain words. Shown on failed rows and announced. */
  error?: string;
  /** Favicon or logo URL. Left out, the type icon shows. */
  iconSrc?: string;
}

/** A file the upload step turned down, with the reason in plain words. */
export interface KnowledgeSourceRejectedFile {
  file: File;
  reason: string;
}

/** A folder the Connect a folder step offers. */
export interface KnowledgeSourceFolder {
  key: string;
  name: string;
  /** Muted second line, e.g. "Google Drive · 38 files". */
  detail?: string;
}

/** Native article attributes the component sets itself. */
type KnowledgeSourcesOwnedKeys = "children" | "title";

export interface KnowledgeSourcesProps extends Omit<ComponentPropsWithoutRef<"article">, KnowledgeSourcesOwnedKeys> {
  /** One row per source, in the order to show. Rows are keyed by id. */
  sources: readonly KnowledgeSource[];
  /**
   * (address) => void. Adds "Add a website" to the Add source menu. The address comes trimmed, without
   * http(s):// or a trailing slash ("example.com/docs"); one that does not parse or is already a site in
   * sources gets an inline error instead.
   */
  onAddWebsite?: (address: string) => void;
  /**
   * (accepted, rejected) => void. Adds "Upload files" to the Add source menu; it opens the file picker.
   * Files that miss `accept` or pass `maxFileSize` come back in rejected with a plain-words reason: add
   * them as failed sources with that reason as error, so none are dropped silently.
   */
  onUpload?: (accepted: File[], rejected: KnowledgeSourceRejectedFile[]) => void;
  /** The file input accept attribute, also checked on upload, e.g. ".pdf,.docx,.md". */
  accept?: string;
  /** Largest file in bytes. Bigger files come back in onUpload's rejected list. */
  maxFileSize?: number;
  /** The muted hint under Upload files, e.g. "PDF, DOCX or MD, max 20 MB". */
  maxSizeLabel?: string;
  /** (key) => void. With `folders`, adds "Connect a folder" to the Add source menu. */
  onConnectFolder?: (key: string) => void;
  /** Folders that can still be connected. Empty shows "All folders connected". */
  folders?: readonly KnowledgeSourceFolder[];
  /** (id) => void. Failed rows show Retry. Set the source back to queued or indexing. */
  onRetry?: (id: string) => void;
  /** (id) => void. Every row shows Remove. Drop the source from `sources`; the row folds away. */
  onRemove?: (id: string) => void;
  /** Card title and list name. Default KitLabels knowledgeSources ("Knowledge sources"). */
  title?: string;
  ref?: Ref<HTMLElement>;
}
