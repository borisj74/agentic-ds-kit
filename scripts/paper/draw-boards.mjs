#!/usr/bin/env node
// Draws one component's boards into the Paper design system file's Components page.
//
//   npm run paper:draw-boards -- <id>
//
// 1. Start the docs app and open /frame/components/<id> and /frame/components/<id>?mode=dark.
// 2. This script listens on 127.0.0.1:43199. In each page run:
//      await window.__paperBoards.post()
//    Each page posts its extracted boards here (nothing leaves this machine).
// 3. The script lays the boards out (one row per variant: its states, then its Dark board;
//    the Sizes board last), under a label board, below whatever is already on the page.
//
// It refuses to draw a board whose name already exists on the page: redrawing first moves the
// old boards to the Archive page (never deletes them) with --archive-old.
import { createServer } from "node:http";
import { connectPaper } from "./mcp-client.mjs";
import { readManifest, writeManifest } from "./manifest.mjs";

const PORT = 43199;
const GAP = 80;
const args = process.argv.slice(2);
const id = args.find((a) => !a.startsWith("--"));
const archiveOld = args.includes("--archive-old");
if (!id) {
  console.error("Usage: npm run paper:draw-boards -- <id> [--archive-old]");
  process.exit(1);
}

const manifest = readManifest();
const fileId = manifest.paper.designSystem.fileId;
const pageId = manifest.paper.designSystem.pages.components;
if (!pageId) {
  console.error("design-files.json has no Components page id (paper.designSystem.pages.components).");
  process.exit(1);
}

/** Collects posts until boards of both themes have arrived (the light and the dark frame page). */
function receive() {
  return new Promise((resolve, reject) => {
    const boards = new Map();
    const server = createServer((req, res) => {
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Access-Control-Allow-Headers", "content-type");
      if (req.method === "OPTIONS") return res.end();
      if (req.method !== "POST") {
        res.statusCode = 405;
        return res.end();
      }
      let body = "";
      req.on("data", (chunk) => (body += chunk));
      req.on("end", () => {
        try {
          for (const board of JSON.parse(body)) boards.set(board.name, board);
          const list = [...boards.values()];
          const done = list.some((b) => b.theme === "dark") && list.some((b) => b.theme !== "dark");
          res.end(JSON.stringify({ received: list.length, waitingFor: done ? null : list.some((b) => b.theme === "dark") ? "light" : "dark" }));
          if (done) {
            server.close();
            resolve(list);
          }
        } catch (error) {
          res.statusCode = 400;
          res.end(String(error));
          reject(error);
        }
      });
    });
    server.listen(PORT, "127.0.0.1", () => {
      console.log(`Waiting for boards on http://127.0.0.1:${PORT}. Run this in both pages:`);
      console.log(`  /frame/components/${id} and /frame/components/${id}?mode=dark`);
      console.log("  await window.__paperBoards.post()");
    });
  });
}

const camel = (prop) => prop.trim().replace(/-([a-z])/g, (_, c) => c.toUpperCase());

/** Splits the extractor's root `<div layer-name style>` into artboard styles and inner HTML. */
export function splitBoard(html) {
  const m = html.match(/^<div layer-name="[^"]*" style="([^"]*)">([\s\S]*)<\/div>$/);
  if (!m) throw new Error("Unexpected board HTML");
  const styles = {};
  for (const decl of m[1].split(";")) {
    const at = decl.indexOf(":");
    if (at < 0) continue;
    const prop = decl.slice(0, at).trim();
    if (["flex-shrink"].includes(prop)) continue;
    styles[camel(prop)] = decl.slice(at + 1).trim();
  }
  return { styles, inner: m[2] };
}

/** Rows: each variant's light states then its Dark board; Sizes last. */
function layout(boards) {
  const rows = [];
  const byVariant = new Map();
  for (const board of boards) {
    if (board.name.endsWith(" · Sizes")) continue;
    const variant = board.name.split(" · ").slice(0, -1).join(" · ");
    if (!byVariant.has(variant)) byVariant.set(variant, []);
    byVariant.get(variant).push(board);
  }
  for (const list of byVariant.values()) {
    rows.push([...list.filter((b) => b.theme !== "dark"), ...list.filter((b) => b.theme === "dark")]);
  }
  const sizes = boards.find((b) => b.name.endsWith(" · Sizes"));
  if (sizes) rows.push([sizes]);
  const grid = sizes ? rows.slice(0, -1) : rows;
  const columns = Math.max(1, ...grid.map((r) => r.length));
  // The Sizes board sits on its own row, so it doesn't widen the first column.
  const colWidth = Array.from({ length: columns }, (_, c) => Math.max(0, ...grid.map((r) => r[c]?.width ?? 0)));
  const colX = colWidth.map((_, c) => colWidth.slice(0, c).reduce((sum, w) => sum + w + GAP, 0));
  let y = 0;
  const placed = [];
  for (const row of rows) {
    row.forEach((board, c) => placed.push({ board, x: colX[c], y }));
    y += Math.max(...row.map((b) => b.height)) + GAP;
  }
  const width = Math.max(colX[columns - 1] + colWidth[columns - 1], sizes?.width ?? 0);
  return { placed, width, height: y - GAP };
}

const boards = await receive();
console.log(`Received ${boards.length} boards.`);
const untokened = [...new Set(boards.flatMap((b) => b.untokened))];

const paper = await connectPaper({ timeoutMs: 120_000 });
try {
  // get_basic_info and get_children stop at 100 boards; the depth-1 tree summary lists them all.
  const tree = await paper.call("get_tree_summary", { fileId, nodeId: `root_node_${pageId}`, depth: 1 });
  const existing = [...String(tree.summary ?? tree).matchAll(/^ {2}Frame "(.*)" \(([^)]+)\)/gm)].map((m) => ({ name: m[1], id: m[2] }));
  const names = new Set([...boards.map((b) => b.name), boards[0]?.name.split(" · ")[0]]);
  const clashes = existing.filter((a) => names.has(a.name));
  if (clashes.length && !archiveOld) {
    console.error(`${clashes.length} boards with these names are already on the page. Re-run with --archive-old to move them to Archive first.`);
    process.exit(1);
  }
  if (clashes.length) {
    const archivePage = manifest.paper.designSystem.pages.archive;
    if (!archivePage) throw new Error("No Archive page id in design-files.json.");
    for (const a of clashes) await paper.call("move_nodes", { fileId, moves: [{ nodeId: a.id, parentId: `root_node_${archivePage}` }] });
    console.log(`Moved ${clashes.length} old boards to Archive.`);
  }

  // Blocks stack top to bottom in drawing order; each component's block is kept in the manifest.
  // A redraw reuses its own slot when the new block fits, otherwise it goes below the rest.
  const blocks = Object.entries(manifest.boards ?? {}).filter(([key, b]) => key !== id && b.block).map(([, b]) => b.block);
  const own = manifest.boards?.[id]?.block;
  const below = blocks.length ? Math.max(...blocks.map((b) => b.top + b.height)) + GAP * 2 : 0;
  const label = boards[0]?.name.split(" · ")[0] ?? id;
  const { placed, width, height } = layout(boards);
  const blockHeight = 80 + GAP + height;
  const fitsOwn = own && !blocks.some((b) => b.top < own.top + blockHeight + GAP * 2 && b.top + b.height > own.top);
  const top = fitsOwn ? own.top : below;

  const labelBoard = await paper.call("create_artboard", {
    fileId,
    pageId,
    name: label,
    styles: { width: `${Math.max(width, 480)}px`, height: "80px", display: "flex", flexDirection: "row", alignItems: "flex-end", gap: "var(--space-6)", paddingBottom: "var(--space-4)", backgroundColor: "transparent" },
  });
  await paper.call("update_styles", { fileId, updates: [{ nodeIds: [labelBoard.id], styles: { left: "0px", top: `${top}px` } }] });
  await paper.call("write_html", {
    fileId,
    targetNodeId: labelBoard.id,
    mode: "insert-children",
    html: `<span layer-name="Component" style="font-family: var(--type-family-heading); font-size: var(--type-size-heading-5); font-weight: var(--type-weight-heading); line-height: var(--type-line-heading-5); letter-spacing: var(--type-tracking-heading-5); color: var(--text-fg); white-space: nowrap">${label}</span><span layer-name="Source" style="font-family: var(--type-family-code); font-size: var(--type-size-code); font-weight: var(--type-weight-code); line-height: var(--type-line-ui-sm); color: var(--text-fg-muted); white-space: nowrap">contracts/${id}.json · /frame/components/${id} · ${boards.length} boards</span>`,
  });
  await paper.call("finish_working_on_nodes", { fileId, nodeIds: [labelBoard.id] });

  const origin = top + 80 + GAP;
  let done = 0;
  for (const { board, x, y } of placed) {
    const { styles, inner } = splitBoard(board.html);
    const art = await paper.call("create_artboard", { fileId, pageId, name: board.name, styles: { ...styles, width: `${board.width}px`, height: `${board.height}px` } });
    await paper.call("update_styles", { fileId, updates: [{ nodeIds: [art.id], styles: { left: `${x}px`, top: `${origin + y}px` } }] });
    if (inner) await paper.call("write_html", { fileId, targetNodeId: art.id, mode: "insert-children", html: inner });
    await paper.call("finish_working_on_nodes", { fileId, nodeIds: [art.id] });
    done += 1;
    if (done % 10 === 0) console.log(`  ${done}/${placed.length}`);
  }
  console.log(`Drew ${done} boards for ${label} under its label board.`);
  const fresh = readManifest();
  fresh.boards ??= {};
  fresh.boards[id] = { ...fresh.boards[id], block: { top, height: blockHeight } };
  writeManifest(fresh);
  if (untokened.length) {
    console.log("Values with no token (drawn as literals, not invented as tokens):");
    for (const u of untokened) console.log(`  ${u}`);
  }
  console.log(`Next: npm run check:paper-boards -- --update ${id} --boards ${done}`);
} finally {
  paper.close();
}
