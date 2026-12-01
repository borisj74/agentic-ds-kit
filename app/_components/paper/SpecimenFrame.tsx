"use client";

import { useEffect } from "react";
import { boardsFor, specimenFor, type PaperBoard } from "@/lib/paper-boards";
import { extractBoards, type SnapshotToken } from "@/lib/paper-extract";
import snapshot from "@/design/paper-tokens.snapshot.json";
import { SPECIMEN_RENDER } from "./specimens";
import styles from "./SpecimenFrame.module.css";

declare global {
  interface Window {
    __paperBoards?: ((names?: string[]) => ReturnType<typeof extractBoards>) & {
      /** Sends the boards to `npm run paper:draw-boards` on this machine. */
      post: (names?: string[]) => Promise<unknown>;
    };
  }
}

function Board({ id, board, index }: { id: string; board: PaperBoard; index: number }) {
  const render = SPECIMEN_RENDER[id];
  const cells = board.sizes
    ? board.sizes.map((size) => ({ key: size, props: { ...board.props, size }, force: undefined, label: size }))
    : board.states.map((state) => ({ key: state.name, props: { ...board.props, ...state.props }, force: state.force, label: state.name }));
  return (
    <section
      className={styles.board}
      data-paper-board={board.name}
      data-paper-theme={board.theme}
      aria-label={board.name}
    >
      {cells.map((cell) => (
        <div key={cell.key} className={styles.cell} data-paper-force={cell.force}>
          {render(cell.props, `${index}-${cell.key}`.replace(/\s+/g, "-").toLowerCase())}
        </div>
      ))}
    </section>
  );
}

/**
 * The Paper boards for one component and one theme, from its contract (lib/paper-boards.ts),
 * rendered with the kit's own component. Light shows the light and Sizes boards, dark the Dark
 * boards. The theme goes on the document root, not a wrapper: semantic aliases declared on
 * `:root` (like `--primary`) only pick up dark values there. The component-board skill reads the
 * boards with `window.__paperBoards()`.
 */
export function SpecimenFrame({ id, mode }: { id: string; mode: "light" | "dark" }) {
  const spec = specimenFor(id);
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", mode);
  }, [mode]);
  useEffect(() => {
    const read = (names?: string[]) => extractBoards((snapshot as { tokens: SnapshotToken[] }).tokens, names);
    window.__paperBoards = Object.assign(read, {
      post: async (names?: string[]) => {
        const response = await fetch("http://127.0.0.1:43199", { method: "POST", body: JSON.stringify(read(names)) });
        return response.json();
      },
    });
    return () => {
      delete window.__paperBoards;
    };
  }, []);
  if (!spec) return null;
  const boards = boardsFor(spec).filter((board) => board.theme === mode);
  return (
    <main className={styles.frame} aria-label={`${spec.label} ${mode} boards`}>
      {boards.map((board, index) => (
        <Board key={board.name} id={id} board={board} index={index} />
      ))}
    </main>
  );
}
