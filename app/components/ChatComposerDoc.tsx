"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChatComposer } from "agentic-ds-kit";
import type { ChatAttachment, ChatComposerMode, PickerModel } from "agentic-ds-kit";
import { AgentDocFrame } from "./AgentDocFrame";
import agentDoc from "./AgentDoc.module.css";

const MODELS: PickerModel[] = [
  { id: "haiku", name: "Haiku 5.5", description: "Fastest, lowest cost" },
  { id: "sonnet", name: "Sonnet 5.5", recommended: true },
  { id: "opus", name: "Opus 5.5", description: "Deepest reasoning" },
];

const COMMANDS = [
  { id: "summarize", label: "summarize", hint: "Summarize the files" },
  { id: "compare", label: "compare", hint: "Compare two periods" },
];

const MENTIONS = [
  { id: "forecast", label: "Q3 forecast.xlsx", kind: "file" as const },
  { id: "maya", label: "Maya Chen", kind: "person" as const },
  { id: "billing", label: "Billing API", kind: "tool" as const },
];

const FILES: ChatAttachment[] = [
  { id: "csv", name: "q3-revenue.csv", size: 48_000, status: "done" },
  { id: "pdf", name: "board-notes.pdf", size: 820_000, status: "done" },
];

const noop = () => {};

/** The board's three states on one sheet, live: empty, typing with files and tokens, working with Stop, then empty again. */
function Playthrough() {
  const [value, setValue] = useState("");
  const [files, setFiles] = useState<ChatAttachment[]>([]);
  const [mode, setMode] = useState<ChatComposerMode>("plan");
  const [model, setModel] = useState("sonnet");
  const [working, setWorking] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const list = timers.current;
    let at = 1200;
    const later = (ms: number, step: () => void) => {
      at += ms;
      list.push(window.setTimeout(step, at));
    };
    const type = (text: string) => {
      for (const char of text) later(45, () => setValue((current) => current + char));
    };
    const press = (key: string) =>
      later(500, () => {
        frameRef.current
          ?.querySelector("textarea")
          ?.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
      });
    const setFile = (id: string, patch: Partial<ChatAttachment>) =>
      setFiles((current) => current.map((file) => (file.id === id ? { ...file, ...patch } : file)));

    later(0, () => setFiles(FILES.map((file) => ({ ...file, status: "uploading", progress: 0 }))));
    for (const progress of [35, 70]) later(300, () => setFiles((current) => current.map((file) => ({ ...file, progress }))));
    later(300, () => setFile("csv", { status: "done", progress: 100 }));
    later(250, () => setFile("pdf", { status: "done", progress: 100 }));
    type("@Q3");
    press("Enter");
    type("/sum");
    press("Enter");
    type("Compare Q3 revenue to plan");
    later(900, () => frameRef.current?.querySelector("form")?.requestSubmit());
    return () => list.forEach((timer) => window.clearTimeout(timer));
  }, []);

  return (
    <div className={agentDoc.frameDrawerLg} ref={frameRef}>
      <ChatComposer
        value={value}
        onValueChange={setValue}
        attachments={files}
        onAttach={noop}
        onAttachmentRemove={(id) => setFiles((current) => current.filter((file) => file.id !== id))}
        mode={mode}
        onModeChange={setMode}
        models={MODELS}
        model={model}
        onModelChange={setModel}
        dictation
        commands={COMMANDS}
        mentions={MENTIONS}
        isThinking={working}
        onStop={() => setWorking(false)}
        onSend={() => {
          setFiles([]);
          setWorking(true);
          timers.current.push(window.setTimeout(() => setWorking(false), 3200));
        }}
      />
    </div>
  );
}

export function ChatComposerDoc() {
  const [run, setRun] = useState(0);
  const framed = (node: ReactNode) => <div className={agentDoc.frameDrawerLg}>{node}</div>;
  return (
    <AgentDocFrame
      id="chatcomposer"
      name="ChatComposer"
      lede="The prompt box on one sheet, with its controls inside. Not Textarea. Chat renders it."
      summary="Empty, then typing with two files, a mention and a command, then working with Stop, then empty again. The sheet keeps its shape; only the last control changes."
      preview={<Playthrough key={run} />}
      actions={[{ label: "Replay", icon: "Play", onClick: () => setRun((count) => count + 1) }]}
      usage="Use ChatComposer for a prompt box outside Chat. Inside Chat, pass the same props to Chat instead. Send is the one solid primary; pass sendAppearance soft when another solid primary shares the view."
      code={`<ChatComposer
  attachments={files}
  onAttach={upload}
  onAttachmentRemove={remove}
  defaultMode="plan"
  models={models}
  model={model}
  onModelChange={setModel}
  dictation
  commands={commands}
  mentions={mentions}
  isThinking={busy}
  onStop={stop}
  onSend={(text, { attachments, tokens, mode, model }) => send(text, { attachments, tokens, mode, model })}
/>`}
      variants={[
        {
          title: "Empty — placeholder follows the mode",
          about: "Plan reads \"What should the plan cover?\", Edit \"Describe the change\". Send is disabled until there is text, a token or a done file.",
          code: `<ChatComposer defaultMode="plan" models={models} model="sonnet" onAttach={upload} dictation />`,
          render: framed(<ChatComposer defaultMode="plan" models={MODELS} model="sonnet" onAttach={noop} dictation />),
        },
        {
          title: "Typing — files in the tray",
          about: "Files and the context are quiet tray chips at the top of the sheet. Type @ or / for a mention or command: the pick becomes a chip at the start of the field.",
          code: `<ChatComposer attachments={files} onAttach={upload} onAttachmentRemove={remove} mentions={mentions} commands={commands} defaultValue="Compare Q3 revenue to plan" />`,
          render: framed(
            <ChatComposer
              attachments={FILES}
              onAttach={noop}
              onAttachmentRemove={noop}
              defaultMode="plan"
              models={MODELS}
              model="sonnet"
              mentions={MENTIONS}
              commands={COMMANDS}
              defaultValue="Compare Q3 revenue to plan"
            />,
          ),
        },
        {
          title: "Uploading and failed",
          about: "An uploading chip shows its progress as text and holds Send. A failed chip has a danger dot and Retry.",
          code: `<ChatComposer attachments={[{ ...csv, status: "uploading", progress: 40 }, { ...pdf, status: "error" }]} onAttachmentRetry={retry} />`,
          render: framed(
            <ChatComposer
              attachments={[
                { ...FILES[0], status: "uploading", progress: 40 },
                { ...FILES[1], status: "error", error: "Upload failed" },
              ]}
              onAttach={noop}
              onAttachmentRetry={noop}
              onAttachmentRemove={noop}
              defaultValue="Compare Q3 revenue to plan"
            />,
          ),
        },
        {
          title: "Working — Send becomes Stop",
          about: "isThinking with onStop: the edge goes faint, the field reads Working…, Attach, Mode and model rest, the mic hides and Stop takes Send's place. No blue in view.",
          code: `<ChatComposer defaultMode="plan" models={models} model="sonnet" isThinking onStop={stop} />`,
          render: framed(<ChatComposer defaultMode="plan" models={MODELS} model="sonnet" onAttach={noop} dictation isThinking onStop={noop} />),
        },
        {
          title: "Context and label",
          about: "context names what the next message is about; composerLabel puts a visible label over the sheet.",
          code: `<ChatComposer composerLabel="Ask about revenue" context={{ label: "MRR · Last 30 days", onRemove: clear }} />`,
          render: framed(<ChatComposer composerLabel="Ask about revenue" context={{ label: "MRR · Last 30 days", onRemove: noop }} onAttach={noop} />),
        },
        {
          title: "Soft Send",
          about: "When another solid primary shares the view, like a waiting ApprovalCard.",
          code: `<ChatComposer sendAppearance="soft" defaultValue="Approve the plan" />`,
          render: framed(<ChatComposer sendAppearance="soft" defaultValue="Approve the plan" onAttach={noop} />),
        },
        {
          title: "Disabled",
          about: "Nothing can be asked yet, like while the data the agent reads is loading.",
          code: `<ChatComposer disabled placeholder="Available when your data loads" />`,
          render: framed(<ChatComposer disabled placeholder="Available when your data loads" onAttach={noop} />),
        },
      ]}
    />
  );
}
