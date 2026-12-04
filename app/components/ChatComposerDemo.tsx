"use client";

import { useEffect, useRef, useState } from "react";
import { Chat } from "agentic-ds-kit";
import type { ChatAttachment, ChatComposerMode, ChatMessage, PickerModel } from "agentic-ds-kit";
import doc from "./ChatDoc.module.css";
import { DemoActions } from "./DemoActions";

const MODELS: PickerModel[] = [
  {
    id: "haiku",
    name: "Claude Haiku 5.5",
    vendor: "Anthropic",
    description: "Fastest, lowest cost",
    contextWindow: "200K",
  },
  {
    id: "sonnet",
    name: "Claude Sonnet 5.5",
    vendor: "Anthropic",
    description: "Balanced default",
    contextWindow: "200K",
    recommended: true,
  },
  { id: "opus", name: "Claude Opus 5.5", vendor: "Anthropic", description: "Deepest reasoning", contextWindow: "200K" },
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

const PROMPT = "Compare Q3 revenue to plan ";

/**
 * A live play-through of the upgraded composer: types a prompt, adds two files (one fails, then
 * Retry works), inserts an @ mention and a / command, switches to Plan, picks a model and sends.
 * It drives the real Chat through its props and the field's own keys; Replay runs it again.
 */
export function ChatComposerDemo() {
  const [run, setRun] = useState(0);
  return (
    <div className={doc.stack}>
      <Playthrough key={run} />
      <DemoActions
        actions={[
          {
            label: "Replay",
            icon: "Play",
            onClick: () => setRun((count) => count + 1),
          },
        ]}
      />
    </div>
  );
}

function Playthrough() {
  const [value, setValue] = useState("");
  const [files, setFiles] = useState<ChatAttachment[]>([]);
  const [mode, setMode] = useState<ChatComposerMode>("ask");
  const [model, setModel] = useState("haiku");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const frameRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timers: number[] = [];
    let at = 400;
    const later = (ms: number, step: () => void) => {
      at += ms;
      timers.push(window.setTimeout(step, at));
    };
    const type = (text: string) => {
      for (const char of text) later(45, () => setValue((current) => current + char));
    };
    const press = (key: string) =>
      later(500, () => {
        const field = frameRef.current?.querySelector("textarea");
        field?.dispatchEvent(
          new KeyboardEvent("keydown", {
            key,
            bubbles: true,
            cancelable: true,
          }),
        );
      });
    const setFile = (id: string, patch: Partial<ChatAttachment>) =>
      setFiles((list) => list.map((file) => (file.id === id ? { ...file, ...patch } : file)));

    type(PROMPT);
    later(300, () =>
      setFiles([
        {
          id: "csv",
          name: "q3-revenue.csv",
          size: 48_000,
          status: "uploading",
          progress: 0,
        },
        {
          id: "pdf",
          name: "board-notes.pdf",
          size: 820_000,
          status: "uploading",
          progress: 0,
        },
      ]),
    );
    for (const progress of [30, 60, 90]) {
      later(250, () => {
        setFile("csv", { progress });
        setFile("pdf", { progress: progress / 2 });
      });
    }
    later(250, () => setFile("csv", { status: "done", progress: 100 }));
    later(300, () => setFile("pdf", { status: "error", error: "Upload failed" }));
    later(900, () => setFile("pdf", { status: "uploading", progress: 40, error: undefined }));
    later(400, () => setFile("pdf", { progress: 80 }));
    later(400, () => setFile("pdf", { status: "done", progress: 100 }));
    type("@Q3");
    press("Enter");
    type("/sum");
    press("Enter");
    later(700, () => setMode("plan"));
    later(900, () => setModel("sonnet"));
    later(900, () => frameRef.current?.querySelector("form")?.requestSubmit());
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, []);

  return (
    <div className={doc.exampleFrame} ref={frameRef}>
      <Chat
        title="Assistant"
        messages={messages}
        value={value}
        onValueChange={setValue}
        attachments={files}
        onAttach={(picked) =>
          setFiles((list) => [
            ...list,
            ...picked.map((file, index) => ({
              id: `${file.name}-${Date.now()}-${index}`,
              name: file.name,
              size: file.size,
              status: "done" as const,
            })),
          ])
        }
        onAttachmentRemove={(id) => setFiles((list) => list.filter((file) => file.id !== id))}
        onAttachmentRetry={(id) =>
          setFiles((list) => list.map((file) => (file.id === id ? { ...file, status: "done" } : file)))
        }
        mode={mode}
        onModeChange={setMode}
        models={MODELS}
        model={model}
        onModelChange={setModel}
        dictation
        commands={COMMANDS}
        mentions={MENTIONS}
        onSend={(text, details) => {
          const model = MODELS.find((item) => item.id === details.model)?.name ?? "the selected model";
          const files = details.attachments.map((file) => file.name).join(" and ");
          const mention = details.tokens.find((token) => token.trigger === "@");
          const command = details.tokens.find((token) => token.trigger === "/");
          const steps = [
            files ? `read ${files}` : null,
            command && mention ? `run /${command.label} on ${mention.label}` : null,
            "compare Q3 to plan",
          ].filter(Boolean);
          setMessages((list) => [
            ...list,
            { id: `u-${list.length}`, role: "user", content: text },
            {
              id: `a-${list.length}`,
              role: "assistant",
              content: `${details.mode === "plan" ? "Planning" : "Working"} with ${model}. I'll ${steps.join(", then ")}.`,
            },
          ]);
          setFiles([]);
        }}
      />
    </div>
  );
}
