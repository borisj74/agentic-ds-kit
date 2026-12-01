// Shared by draw-boards and sync-boards: receiving boards from the frame pages, and reading the
// extractor's HTML back into styles and a node tree.
import { createServer } from "node:http";

export const PORT = 43199;

/** Collects posts until boards of both themes have arrived (the light and the dark frame page). */
export function receive(id) {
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

export const camel = (prop) => prop.trim().replace(/-([a-z])/g, (_, c) => c.toUpperCase());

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


/** Turns `a: 1; b-c: 2` into { a: "1", bC: "2" }. */
export function cssToStyles(css) {
  const styles = {};
  for (const decl of css.split(";")) {
    const at = decl.indexOf(":");
    if (at < 0) continue;
    styles[camel(decl.slice(0, at))] = decl.slice(at + 1).trim();
  }
  return styles;
}

const unescape = (text) => text.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

/**
 * Parses the extractor's own HTML (div and span elements with layer-name and style, icon
 * wrappers holding a raw <svg>) into { tag, name, styles, text, children }. An icon wrapper's
 * SVG is kept opaque: its node is matched, its insides are not.
 */
export function parseBoardHtml(html) {
  let i = 0;
  const parseNode = () => {
    const open = html.slice(i).match(/^<(div|span)((?:\s+[\w-]+="[^"]*")*)\s*>/);
    if (!open) throw new Error(`Unexpected HTML at ${i}: ${html.slice(i, i + 60)}`);
    i += open[0].length;
    const attrs = Object.fromEntries([...open[2].matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
    const node = { tag: open[1], name: attrs["layer-name"] ?? null, styles: cssToStyles(attrs.style ?? ""), text: null, children: [] };
    const close = `</${open[1]}>`;
    while (!html.startsWith(close, i)) {
      if (html.startsWith("<svg", i)) {
        const end = html.indexOf("</svg>", i) + 6;
        node.children.push({ tag: "svg", name: null, styles: null, text: null, children: [] });
        i = end;
      } else if (html.startsWith("<div", i) || html.startsWith("<span", i)) {
        node.children.push(parseNode());
      } else {
        const next = html.indexOf("<", i);
        node.text = (node.text ?? "") + unescape(html.slice(i, next));
        i = next;
      }
    }
    i += close.length;
    return node;
  };
  return parseNode();
}

/** Reads a get_tree_summary dump into { component, name, id, children }. */
export function parseTreeSummary(summary) {
  const root = { component: "root", name: "", id: null, children: [], depth: -1 };
  const stack = [root];
  for (const line of String(summary).split("\n")) {
    // The page root prints with no component word: ` "" (root_node_p-2-0)`.
    const m = line.match(/^(\s*)(?:(\w+) )?"(.*)" \(([^)]+)\)/);
    if (!m) continue;
    const depth = Math.floor(m[1].length / 2);
    const node = { component: m[2] ?? "root", name: m[3], id: m[4], children: [], depth };
    while (stack.length && stack[stack.length - 1].depth >= depth) stack.pop();
    stack[stack.length - 1].children.push(node);
    stack.push(node);
  }
  return root.children[0];
}
