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

/** Native article attributes the component sets itself. */
type KnowledgeSourcesOwnedKeys = "children" | "title";

export interface KnowledgeSourcesProps extends Omit<ComponentPropsWithoutRef<"article">, KnowledgeSourcesOwnedKeys> {
  /** One row per source, in the order to show. Rows are keyed by id. */
  sources: readonly KnowledgeSource[];
  /** (url) => void. Shows Add website. The url is trimmed and starts with https:// unless it had a scheme. */
  onAddWebsite?: (url: string) => void;
  /** (files) => void. Shows the compact kit FileUpload (Choose files, drag and drop). */
  onAddFiles?: (files: File[]) => void;
  /** Passed to the FileUpload: the input accept attribute. */
  accept?: string;
  /** Passed to the FileUpload: the limits line, e.g. "PDF, DOCX or MD, max 20 MB". */
  maxSizeLabel?: string;
  /** (id) => void. Failed rows show Retry. Set the source back to queued or indexing. */
  onRetry?: (id: string) => void;
  /** (id) => void. Every row shows Remove. Drop the source from `sources`; the row folds away. */
  onRemove?: (id: string) => void;
  /** Card title and list name. Default KitLabels knowledgeSources ("Knowledge sources"). */
  title?: string;
  ref?: Ref<HTMLElement>;
}
