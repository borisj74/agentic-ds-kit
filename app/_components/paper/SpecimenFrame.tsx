"use client";

import { useEffect } from "react";
import { boardsFor, specimenFor, type PaperBoard } from "@/lib/paper-boards";
import { extractBoards, type SnapshotToken } from "@/lib/paper-extract";
import snapshot from "@/design/paper-tokens.snapshot.json";
import { SPECIMEN_RENDER } from "./specimens";
import styles from "./SpecimenFrame.module.css";

declare global {
  interface Window {
    __paperBoards?: (names?: string[]) => ReturnType<typeof extractBoards>;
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
      data-theme={board.theme}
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
 * Every Paper board for one component, from its contract (lib/paper-boards.ts), rendered with the
 * kit's own component. The component-board skill reads them with `window.__paperBoards()`.
 */
export function SpecimenFrame({ id }: { id: string }) {
  const spec = specimenFor(id);
  useEffect(() => {
    window.__paperBoards = (names) => extractBoards((snapshot as { tokens: SnapshotToken[] }).tokens, names);
    return () => {
      delete window.__paperBoards;
    };
  }, []);
  if (!spec) return null;
  const boards = boardsFor(spec);
  return (
    <main className={styles.frame} aria-label={`${spec.label} boards`}>
      {boards.map((board, index) => (
        <Board key={board.name} id={id} board={board} index={index} />
      ))}
    </main>
  );
}
