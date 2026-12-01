#!/usr/bin/env node
// Updates a component's existing Paper boards in place from the code. Never creates or deletes.
//
//   npm run paper:sync-boards -- <id> [--dry-run]
//
// Same intake as draw-boards: it listens on 127.0.0.1:43199 and the two frame pages
// (/frame/components/<id> and ?mode=dark) post their boards with
// `await window.__paperBoards.post()`. For each board it walks the Paper node tree next to the
// freshly extracted HTML and sets every node's styles to what the code renders now, keeping
// node ids. A board whose structure no longer matches (different number of children) is listed
// and left alone: it needs Boris's call, not a silent redraw. A board missing from Paper is
// listed too; draw-boards creates missing ones.
import { connectPaper } from "./mcp-client.mjs";
import { parseBoardHtml, parseTreeSummary, receive } from "./boards-lib.mjs";
import { readManifest } from "./manifest.mjs";

const args = process.argv.slice(2);
const id = args.find((a) => !a.startsWith("--"));
const dryRun = args.includes("--dry-run");
if (!id) {
  console.error("Usage: npm run paper:sync-boards -- <id> [--dry-run]");
  process.exit(1);
}

const manifest = readManifest();
const fileId = manifest.paper.designSystem.fileId;
const pageId = manifest.paper.designSystem.pages.components;

const TEXT_PROPS = new Set(["color", "fontFamily", "fontSize", "fontWeight", "lineHeight", "letterSpacing", "textTransform", "whiteSpace"]);
// What a frame that used to hold a styled text run is reset to when the code no longer gives it a box.
const BOX_RESET = { paddingTop: "0px", paddingRight: "0px", paddingBottom: "0px", paddingLeft: "0px", backgroundColor: "transparent", boxShadow: "none", borderRadius: "0px" };

/** Pairs extracted nodes with Paper nodes. Returns updates, or a reason when shapes differ. */
function pair(html, paper, path, updates) {
  if (html.tag === "svg") return null; // icon glyphs stay as drawn
  // Paper draws a text run that has a box (padding, fill) as a Frame holding one Text node.
  if (html.children.length === 0 && html.text != null && paper.children.length === 1 && paper.children[0].component === "Text") {
    const box = { ...BOX_RESET };
    const text = {};
    for (const [key, value] of Object.entries(html.styles ?? {})) (TEXT_PROPS.has(key) ? text : box)[key] = value;
    box.flexShrink = "0";
    box.display = box.display ?? "flex";
    if (!box.width) box.width = "fit-content";
    if (!box.height) box.height = "fit-content";
    box.alignItems = box.alignItems ?? "center";
    updates.push({ nodeIds: [paper.id], styles: box });
    updates.push({ nodeIds: [paper.children[0].id], styles: { ...text, width: "fit-content", whiteSpace: "nowrap", flexShrink: "0" } });
    return null;
  }
  if (html.children.length !== paper.children.length) {
    return `${path}: code has ${html.children.length} children, Paper has ${paper.children.length}`;
  }
  if (html.styles) {
    const styles = { ...html.styles };
    delete styles.flexShrink;
    styles.flexShrink = "0";
    updates.push({ nodeIds: [paper.id], styles });
  }
  for (let i = 0; i < html.children.length; i += 1) {
    const problem = pair(html.children[i], paper.children[i], `${path} › ${paper.children[i].name}`, updates);
    if (problem) return problem;
  }
  return null;
}

const boards = await receive(id);
console.log(`Received ${boards.length} boards.`);
const paper = await connectPaper({ timeoutMs: 120_000 });
try {
  const page = parseTreeSummary(
    (await paper.call("get_tree_summary", { fileId, nodeId: `root_node_${pageId}`, depth: 1 })).summary,
  );
  const onPage = new Map(page.children.map((n) => [n.name, n.id]));
  const missing = [];
  const changed = [];
  let nodes = 0;
  let synced = 0;
  for (const board of boards) {
    const boardId = onPage.get(board.name);
    if (!boardId) {
      missing.push(board.name);
      continue;
    }
    const tree = parseTreeSummary((await paper.call("get_tree_summary", { fileId, nodeId: boardId, depth: 10 })).summary);
    const html = parseBoardHtml(board.html);
    const updates = [];
    const problem = pair(html, tree, board.name, updates);
    if (problem) {
      changed.push(problem);
      continue;
    }
    // The board itself hugs its content.
    updates[0].styles = { ...updates[0].styles, width: "fit-content", height: "fit-content" };
    delete updates[0].styles.flexShrink;
    nodes += updates.length;
    synced += 1;
    if (!dryRun) {
      await paper.call("update_styles", { fileId, updates });
      await paper.call("finish_working_on_nodes", { fileId, nodeIds: [boardId] });
    }
  }
  console.log(`${dryRun ? "Would update" : "Updated"} ${nodes} nodes on ${synced} boards in place.`);
  if (changed.length) {
    console.log(`Structure differs, left alone (${changed.length}):`);
    for (const c of changed) console.log(`  ${c}`);
  }
  if (missing.length) {
    console.log(`Not on the page yet (draw-boards creates them) (${missing.length}):`);
    for (const m of missing) console.log(`  ${m}`);
  }
  const untokened = [...new Set(boards.flatMap((b) => b.untokened))];
  if (untokened.length) {
    console.log("Values with no token (kept literal):");
    for (const u of untokened) console.log(`  ${u}`);
  }
} finally {
  paper.close();
}
