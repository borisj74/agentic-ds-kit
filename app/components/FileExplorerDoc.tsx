"use client";

import { useEffect, useState } from "react";
import { FileExplorer, type FileExplorerNode } from "agentic-ds-kit";
import { AgentDocFrame } from "./AgentDocFrame";
import agentDoc from "./AgentDoc.module.css";

// An example project after an agent fixed invoice rounding: six files touched.
const TREE: FileExplorerNode[] = [
  {
    name: "src",
    children: [
      {
        name: "app",
        children: [
          { name: "page.tsx", status: "modified" },
          { name: "layout.tsx" },
          { name: "globals.css" },
        ],
      },
      {
        name: "billing",
        children: [
          { name: "invoice.ts", status: "modified" },
          { name: "invoice.test.ts", status: "added" },
          { name: "rounding.ts", status: "added" },
          { name: "legacyTotals.ts", status: "deleted" },
          { name: "tax.ts" },
        ],
      },
      { name: "lib", children: [{ name: "format.ts" }, { name: "dates.ts" }] },
    ],
  },
  { name: "docs", children: [{ name: "billing.md", status: "modified" }, { name: "setup.md" }] },
  { name: "public", children: [{ name: "logo.svg" }] },
  { name: "package.json" },
  { name: "README.md" },
];

const START_OPEN = ["src", "src/billing"];
const START_FILE = "src/billing/invoice.ts";
const NO_MATCH = "settings";
const NEXT_FILE = "src/billing/rounding.ts";

/**
 * The play-through: it opens on the file the agent is working on, turns on Only changed, types a
 * filter that matches nothing, presses Clear filter, then picks another changed file. Replay starts over.
 */
function usePlayThrough() {
  const [run, setRun] = useState(0);
  const [open, setOpen] = useState(START_OPEN);
  const [selected, setSelected] = useState(START_FILE);
  const [onlyChanged, setOnlyChanged] = useState(false);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    const timers: number[] = [];
    const script: [number, () => void][] = [[1400, () => setOnlyChanged(true)]];
    for (let i = 1; i <= NO_MATCH.length; i += 1) script.push([i === 1 ? 1400 : 110, () => setFilter(NO_MATCH.slice(0, i))]);
    script.push([1600, () => setFilter("")]);
    script.push([1400, () => setSelected(NEXT_FILE)]);
    let at = 0;
    for (const [wait, step] of script) {
      at += wait;
      timers.push(window.setTimeout(step, at));
    }
    return () => {
      for (const timer of timers) window.clearTimeout(timer);
    };
  }, [run]);

  return {
    run,
    open,
    selected,
    onlyChanged,
    filter,
    setOpen,
    setSelected,
    setOnlyChanged,
    setFilter,
    replay: () => {
      setOpen(START_OPEN);
      setSelected(START_FILE);
      setOnlyChanged(false);
      setFilter("");
      setRun((n) => n + 1);
    },
  };
}

export function FileExplorerDoc() {
  const demo = usePlayThrough();
  return (
    <AgentDocFrame
      frame="md"
      id="fileexplorer"
      name="FileExplorer"
      lede="The project's files with every one the agent touched marked M, A or D, so people find its work without opening every folder."
      summary="Changed files carry their letter in a fixed column on the right, in the status colour: M modified, A added, D deleted (struck through). A folder that holds a change shows a dot. Filter by name, or turn on Only changed to hide every untouched file. Click a file to pick it; its path shows in the footer."
      preview={
        <div key={demo.run} className={agentDoc.stack}>
          <FileExplorer
            tree={TREE}
            open={demo.open}
            onOpenChange={demo.setOpen}
            selected={demo.selected}
            onSelectedChange={demo.setSelected}
            onlyChanged={demo.onlyChanged}
            onOnlyChangedChange={demo.setOnlyChanged}
            filter={demo.filter}
            onFilterChange={demo.setFilter}
          />
        </div>
      }
      actions={[{ label: "Replay", icon: "Play", onClick: demo.replay }]}
      usage="Pass the project tree as nodes ({ name, children?, status? }); a node with children is a folder, and status (modified, added or deleted) goes on files only, since folders work out their own dot. Paths are folder names joined with /, as in src/app/page.tsx, and every callback speaks in paths. Each pair is controlled or not: open and defaultOpen, selected and defaultSelected, onlyChanged and defaultOnlyChanged, filter and defaultFilter. The filter keeps matching names plus the folders that lead to them and opens those folders; with no match, Empty shows with Clear filter. Only changed hides every untouched file and the footer reads 6 files changed. File icons come from the extension; pass fileIcon to choose your own Lucide icon. The tree grows to about 11 rows, then scrolls inside and fades the last row. Only live changes move: rows glide to their new places, new rows rise in, rows that leave fade where they were, folders open with an eased height and the footer path crossfades. One polite live region says only the filter result and the Only changed state."
      code={`<FileExplorer
  tree={projectTree}
  defaultOpen={["src", "src/billing"]}
  defaultSelected="src/billing/invoice.ts"
  onSelectedChange={openDiff}
/>`}
      variants={[
        {
          title: "Only changed",
          about: "Untouched files are hidden and the folders that lead to changes open. The footer counts the changes.",
          code: `<FileExplorer tree={projectTree} defaultOnlyChanged />`,
          render: <FileExplorer tree={TREE} defaultOnlyChanged />,
        },
        {
          title: "No match",
          about: "A filter that matches nothing shows the kit Empty with Clear filter.",
          code: `<FileExplorer tree={projectTree} defaultFilter="settings" />`,
          render: <FileExplorer tree={TREE} defaultFilter="settings" />,
        },
      ]}
    />
  );
}
