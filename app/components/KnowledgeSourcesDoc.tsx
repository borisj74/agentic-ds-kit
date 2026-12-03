"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { KnowledgeSources } from "agentic-ds-kit";
import type { KnowledgeSource, KnowledgeSourceFolder } from "agentic-ds-kit";
import { CodeBlock } from "./CodeBlock";
import styles from "./ComponentDoc.module.css";
import agentDoc from "./AgentDoc.module.css";
import { DocTabList } from "./DocTabList";
import { DocNotes } from "./DocNotes";
import { DemoActions } from "./DemoActions";

/** How a demo source indexes: percent per tick, and where it fails (if it does) until retried. */
interface Plan {
  rate: number;
  failAt?: number;
  error?: string;
}

const TICK_MS = 120;
/** How many sources index at once; the rest wait as queued. */
const PARALLEL = 2;

const START: { source: KnowledgeSource; plan: Plan }[] = [
  { source: { id: "handbook", name: "pricing-handbook.pdf", type: "file", status: "queued", size: 2516582 }, plan: { rate: 4 } },
  { source: { id: "docs", name: "docs.example.com", type: "site", status: "queued", count: 142 }, plan: { rate: 2.5 } },
  {
    source: { id: "scan", name: "contracts-scan-2019.pdf", type: "file", status: "queued", size: 8808038 },
    plan: { rate: 3, failAt: 42, error: "Scanned PDF has no text layer" },
  },
  { source: { id: "legal", name: "Legal templates", type: "folder", status: "queued", count: 38 }, plan: { rate: 3.5 } },
];

interface Demo {
  sources: KnowledgeSource[];
  plans: Record<string, Plan>;
}

function startDemo(): Demo {
  return {
    sources: START.map((s) => s.source),
    plans: Object.fromEntries(START.map((s) => [s.source.id, s.plan])),
  };
}

/** One beat: indexing sources fill (or fail at their mark), and queued ones start while there is room. */
function tick(demo: Demo): Demo {
  let running = demo.sources.filter((s) => s.status === "indexing").length;
  let changed = false;
  const sources = demo.sources.map((source) => {
    const plan = demo.plans[source.id];
    if (!plan) return source;
    if (source.status === "indexing") {
      changed = true;
      const next = Math.min(100, (source.progress ?? 0) + plan.rate);
      if (plan.failAt !== undefined && next >= plan.failAt) {
        running -= 1;
        return { ...source, status: "failed" as const, progress: undefined, error: plan.error };
      }
      if (next >= 100) {
        running -= 1;
        return { ...source, status: "ready" as const, progress: undefined };
      }
      return { ...source, progress: next };
    }
    if (source.status === "queued" && running < PARALLEL) {
      changed = true;
      running += 1;
      return { ...source, status: "indexing" as const, progress: 0 };
    }
    return source;
  });
  return changed ? { ...demo, sources } : demo;
}

const FOLDERS: KnowledgeSourceFolder[] = [
  { key: "support", name: "Support macros", detail: "Google Drive · 64 files" },
  { key: "sales", name: "Sales playbooks", detail: "SharePoint · 21 files" },
];

/** A website the demo adds by itself a moment in: it queues behind the two running, then indexes. */
const SCRIPTED_SITE = "help.example.com/guides";
const SCRIPTED_AT_MS = 2400;

const LIMIT_LABEL = "PDF, DOCX or MD, max 20 MB";
const MAX_FILE_SIZE = 20 * 1024 * 1024;

const STATIC: KnowledgeSource[] = [
  { id: "a", name: "pricing-handbook.pdf", type: "file", status: "ready", size: 2516582 },
  { id: "b", name: "docs.example.com", type: "site", status: "indexing", progress: 64, count: 142 },
  { id: "c", name: "Legal templates", type: "folder", status: "queued", count: 38 },
  { id: "d", name: "contracts-scan-2019.pdf", type: "file", status: "failed", error: "Scanned PDF has no text layer", size: 8808038 },
];
const noop = () => {};

const VARIANT_DOCS: { title: string; about: string; code: string; render: ReactNode }[] = [
  {
    title: "Every status",
    about: "Ready, indexing with its bar, queued, and failed with its reason in place of the size. Each status is an icon plus a word.",
    code: `<KnowledgeSources sources={sources} onRetry={retry} onRemove={remove} />`,
    render: <KnowledgeSources sources={STATIC} onRetry={noop} onRemove={noop} />,
  },
  {
    title: "Read only",
    about: "Without onUpload, onAddWebsite, onConnectFolder, onRetry or onRemove, it only shows what the agent knows and how far each source is.",
    code: `<KnowledgeSources sources={sources} title="What the agent knows" />`,
    render: <KnowledgeSources sources={STATIC.slice(0, 3)} title="What the agent knows" />,
  },
  {
    title: "No sources yet",
    about: "An empty list shows a kit Empty with an outline Add source button under it.",
    code: `<KnowledgeSources sources={[]} onUpload={upload} onAddWebsite={addSite} />`,
    render: <KnowledgeSources sources={[]} onUpload={noop} onAddWebsite={noop} maxSizeLabel={LIMIT_LABEL} />,
  },
];

export function KnowledgeSourcesDoc() {
  const [tab, setTab] = useState<"preview" | "variants">("preview");
  const [demo, setDemo] = useState<Demo>(startDemo);
  const [connected, setConnected] = useState<string[]>([]);
  const [run, setRun] = useState(0);
  const nextId = useRef(0);

  useEffect(() => {
    const id = window.setInterval(() => setDemo(tick), TICK_MS);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => add({ name: SCRIPTED_SITE, type: "site", count: 56 }, { rate: 5 }), SCRIPTED_AT_MS);
    return () => window.clearTimeout(id);
  }, [run]);

  function add(source: Omit<KnowledgeSource, "id" | "status">, plan: Plan) {
    nextId.current += 1;
    const id = `added-${nextId.current}`;
    setDemo((d) => ({ sources: [...d.sources, { ...source, id, status: "queued" }], plans: { ...d.plans, [id]: plan } }));
  }

  function addFailed(source: Omit<KnowledgeSource, "id" | "status">, error: string) {
    nextId.current += 1;
    const id = `added-${nextId.current}`;
    setDemo((d) => ({ ...d, sources: [...d.sources, { ...source, id, status: "failed", error }] }));
  }

  // Retry works: the failure was the old pass, so the new one runs to the end.
  function retry(id: string) {
    setDemo((d) => ({
      sources: d.sources.map((s) => (s.id === id ? { ...s, status: "indexing", progress: 0, error: undefined } : s)),
      plans: { ...d.plans, [id]: { rate: d.plans[id]?.rate ?? 3 } },
    }));
  }

  function connect(key: string) {
    const folder = FOLDERS.find((f) => f.key === key);
    if (!folder) return;
    setConnected((keys) => [...keys, key]);
    add({ name: folder.name, type: "folder", count: Number(folder.detail?.match(/\d+/)?.[0] ?? 0) }, { rate: 4 });
  }

  function replay() {
    setDemo(startDemo());
    setConnected([]);
    setRun((n) => n + 1);
  }

  function remove(id: string) {
    setDemo((d) => ({ ...d, sources: d.sources.filter((s) => s.id !== id) }));
  }

  return (
    <div>
      <header className={styles.hero}>
        <h2 className={styles.heroTitle}>KnowledgeSources</h2>
        <p className={styles.lede}>The files, websites and folders an agent knows, and how far each is indexed. Not FileUpload.</p>
      </header>

      <section className={styles.master} aria-labelledby="knowledgesources-master">
        <div className={styles.masterHeader}>
          <h2 id="knowledgesources-master" className={styles.masterTitle}>
            Master
          </h2>
          <p className={styles.masterSummary}>
            Four sources index two at a time, and a website joins a moment in: it queues, then indexes. The scanned PDF fails partway; Retry it and it runs to the end. Add source uploads
            files, adds a website (it queues, then indexes) or connects a folder. Remove a row, or Replay.
          </p>
          <DocTabList value={tab} onChange={(id) => setTab(id as "preview" | "variants")} />
        </div>

        {tab === "preview" ? (
          <div role="tabpanel" aria-label="Preview">
            <div className={styles.layout}>
              <div className={styles.canvas}>
                <div className={styles.canvasStack}>
                  <div className={agentDoc.narrow}>
                    <KnowledgeSources
                      sources={demo.sources}
                      onAddWebsite={(address) => add({ name: address, type: "site", count: 24 }, { rate: 5 })}
                      onUpload={(accepted, rejected) => {
                        accepted.forEach((file) => add({ name: file.name, type: "file", size: file.size }, { rate: 6 }));
                        // Turned-down files join as failed rows with the reason, so none vanish.
                        rejected.forEach(({ file, reason }) => addFailed({ name: file.name, type: "file", size: file.size }, reason));
                      }}
                      accept=".pdf,.docx,.md"
                      maxFileSize={MAX_FILE_SIZE}
                      maxSizeLabel={LIMIT_LABEL}
                      folders={FOLDERS.filter((f) => !connected.includes(f.key))}
                      onConnectFolder={connect}
                      onRetry={retry}
                      onRemove={remove}
                    />
                  </div>
                  <DemoActions actions={[{ label: "Replay", icon: "RotateCcw", onClick: replay }]} />
                </div>
              </div>
            </div>
            <DocNotes>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Your app indexes; pass each source&apos;s status and progress in as it moves. Set a failed source&apos;s error
                  in plain words. onRetry should set it back to indexing at 0, and onRemove should drop it from sources: its row
                  folds away in place and focus moves to the next row. onUpload gets rejected files with a reason: add them as failed rows.
                  Only status changes are announced to screen readers.
                </p>
              </div>
              <CodeBlock
                code={`<KnowledgeSources
  sources={[
    { id: "handbook", name: "pricing-handbook.pdf", type: "file", status: "ready", size: 2516582 },
    { id: "docs", name: "docs.example.com", type: "site", status: "indexing", progress: 64, count: 142 },
  ]}
  onUpload={(accepted, rejected) => upload(accepted, rejected)}
  accept=".pdf,.docx,.md"
  maxFileSize={20 * 1024 * 1024}
  maxSizeLabel="PDF, DOCX or MD, max 20 MB"
  onAddWebsite={addSite}
  folders={folders}
  onConnectFolder={connectFolder}
  onRetry={retrySource}
  onRemove={removeSource}
/>`}
              />
            </DocNotes>
          </div>
        ) : (
          <div className={styles.variants} role="tabpanel" aria-label="Variants">
            {VARIANT_DOCS.map((doc) => (
              <section key={doc.title} className={styles.example}>
                <h2 className={styles.exampleTitle}>{doc.title}</h2>
                <div className={styles.exampleCanvas}>
                  <div className={agentDoc.narrow}>{doc.render}</div>
                </div>
                <div>
                  <h3 className={styles.usageTitle}>Usage</h3>
                  <p className={styles.usageBody}>{doc.about}</p>
                </div>
                <CodeBlock code={doc.code} />
              </section>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
