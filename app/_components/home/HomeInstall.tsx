"use client";

import NextLink from "next/link";
import { useState } from "react";
import { CodeSnippet, Link, Tabs, TreeView, type TreeViewItem } from "agentic-ds-kit";
import { INSTALL_PATTERNS, type InstallFile, type InstallPattern } from "@/lib/home-install.sample";
import { InstallLive } from "./HomeInstallLive";
import styles from "./Home.module.css";
import install from "./HomeInstall.module.css";

/** How many of a file's first lines the code pane shows. */
const SHOWN_LINES = 15;

/** The kit itself, as the one entry under node_modules/: it is imported, never copied. */
const KIT_ROW: TreeViewItem = { id: "node_modules", label: "node_modules/agentic-ds-kit", icon: "Package", disabled: true };

/** Every file the add command writes, keyed by its path under patterns/. */
function filesOf(pattern: InstallPattern): Map<string, InstallFile> {
  const files = new Map<string, InstallFile>();
  for (const file of pattern.files) files.set(`${pattern.id}/${file.name}`, file);
  for (const dep of pattern.requires) for (const file of dep.files) files.set(`${dep.id}/${file.name}`, file);
  return files;
}

/** patterns/ with the pattern's folder open, any folder it needs beside it, then the kit. */
function treeOf(pattern: InstallPattern): TreeViewItem[] {
  const folder = (id: string, files: InstallFile[]): TreeViewItem => ({
    id,
    label: `${id}/`,
    children: files.map((file) => ({ id: `${id}/${file.name}`, label: file.name })),
  });
  return [
    {
      id: "patterns",
      label: "patterns/",
      children: [folder(pattern.id, pattern.files), ...pattern.requires.map((dep) => folder(dep.id, dep.files))],
    },
    KIT_ROW,
  ];
}

/**
 * One pattern's panel: its add command to copy, then what that command writes. The file tree
 * picks the file the code pane shows; the live pane runs the pattern itself.
 */
function InstallPanel({ pattern }: { pattern: InstallPattern }) {
  const files = filesOf(pattern);
  const [path, setPath] = useState(`${pattern.id}/${pattern.main}`);
  const file = files.get(path);
  const head = file ? file.head.split("\n").slice(0, SHOWN_LINES).join("\n") : "";

  return (
    <div className={install.panel}>
      <div className={install.command}>
        <CodeSnippet code={`npx agentic-ds-kit add ${pattern.id}`} ariaLabel={`Add ${pattern.label}`} />
        <p className={install.caption}>{pattern.caption}</p>
      </div>

      <div className={install.writes}>
        <p className={install.bar}>
          It writes into <code className={install.path}>components/patterns/</code>
        </p>
        <div className={install.panes}>
          <div className={install.tree}>
            <TreeView
              label={`Files ${pattern.label} adds`}
              size="sm"
              selection="single"
              showIcons
              defaultExpanded={["patterns", pattern.id]}
              selected={[path]}
              onSelectedChange={(next) => {
                const picked = next[0];
                if (picked && files.has(picked)) setPath(picked);
              }}
              items={treeOf(pattern)}
            />
          </div>

          <div className={install.code}>
            {file ? (
              <CodeSnippet
                className={install.snippet}
                title={path}
                language={`${file.lines} lines`}
                code={head}
                showLineNumbers
                copyable={false}
              />
            ) : null}
          </div>

          <div className={install.live}>
            <div className={install.liveBar}>
              <span>{pattern.label}, live</span>
              <span className={install.liveState}>{pattern.state}</span>
            </div>
            <div className={install.liveStage}>
              <InstallLive id={pattern.id} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Install: copy a pattern in with the CLI. Kit line tabs pick the pattern; each tab shows its add
 * command, the files it writes (real names, line counts and first lines) and the pattern running.
 */
export function HomeInstall() {
  const [tab, setTab] = useState(INSTALL_PATTERNS[0].id);

  return (
    <section id="install" className={styles.section} aria-labelledby="install-title">
      <div className={`${styles.head} ${styles.headCentred}`}>
        <h2 id="install-title" className={`${styles.title} ${styles.titleH3}`}>
          Copy a pattern in,
          <br />
          then make it yours
        </h2>
        <p className={styles.sub}>
          The CLI writes a whole layout into your app as plain files. The kit components inside still come from the
          package.
        </p>
        <Link href="/get-started" variant="standalone" linkAs={NextLink}>
          How the CLI works
        </Link>
      </div>

      <Tabs
        className={install.tabs}
        ariaLabel="Pattern to add"
        value={tab}
        onChange={setTab}
        items={INSTALL_PATTERNS.map((pattern) => ({
          id: pattern.id,
          label: pattern.label,
          content: <InstallPanel pattern={pattern} />,
        }))}
      />
    </section>
  );
}
