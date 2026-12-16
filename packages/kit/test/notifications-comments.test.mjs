/**
 * NotificationStack and CommentThread from the redesign board: groups, row actions, the rail marker
 * and New badge, mentions and the @ member list. Runs against the built kit (dist); `npm test` builds first.
 */
import assert from "node:assert/strict";
import { register } from "node:module";
import { before, describe, test } from "node:test";

register(
  "data:text/javascript," +
    encodeURIComponent(`
export async function load(url, context, next) {
  if (url.endsWith(".css")) return { format: "module", source: "", shortCircuit: true };
  return next(url, context);
}`),
);

let h;
let render;
let NotificationStack;
let groupItems;
let CommentThread;
let splitMentions;
let mentionQuery;
let matchMembers;

const noop = () => {};
const ITEMS = [
  { id: "a", title: "Payment failed", body: "INV-1842", createdAt: "09:42", read: false, tone: "danger", group: "Today", action: { label: "Retry payment", onClick: noop } },
  { id: "b", title: "Invoice paid", createdAt: "16:20", read: true, tone: "success", group: "Yesterday" },
  { id: "c", title: "Dispute opened", createdAt: "08:15", read: false, tone: "warning", group: "Today" },
];
const PRIYA = { id: "p", name: "Priya Shah" };
const DANIEL = { id: "d", name: "Daniel Okafor" };
const MEMBERS = [
  { ...PRIYA, role: "Billing ops" },
  { id: "n", name: "Paul Nguyen", role: "Support" },
];

before(async () => {
  const React = await import("react");
  h = React.createElement;
  ({ renderToStaticMarkup: render } = await import("react-dom/server"));
  ({ NotificationStack, groupItems } = await import("../dist/ui/NotificationStack/NotificationStack.js"));
  ({ CommentThread, splitMentions, mentionQuery, matchMembers } = await import("../dist/ui/CommentThread/CommentThread.js"));
});

describe("NotificationStack", () => {
  test("groupItems gathers by group in first-seen order", () => {
    const sections = groupItems(ITEMS);
    assert.deepEqual(
      sections.map((s) => [s.heading, s.items.map((i) => i.id)]),
      [
        ["Today", ["a", "c"]],
        ["Yesterday", ["b"]],
      ],
    );
    assert.deepEqual(groupItems([{ id: "x", title: "x", createdAt: "1m", read: true }]).map((s) => s.heading), [undefined]);
  });

  test("inline renders group headings, New badges, the row action and ghost/outline buttons", () => {
    const html = render(h(NotificationStack, { inline: true, items: ITEMS, onItemClick: noop, onMarkAll: noop, onViewAll: noop }));
    assert.match(html, /<h4[^>]*>Today<\/h4>/);
    assert.match(html, /<h4[^>]*>Yesterday<\/h4>/);
    assert.equal((html.match(/>New<\/span>/g) ?? []).length, 2, "one New badge per unread item");
    assert.equal((html.match(/New\. <\/span>/g) ?? []).length, 2, "unread rows say New to screen readers");
    assert.match(html, />Retry payment</);
    assert.match(html, />Mark all read</);
    assert.match(html, />View all notifications</);
    assert.match(html, /aria-live="polite"/);
    // The row action is a sibling of the row button, never nested in it.
    assert.doesNotMatch(html, /<button[^>]*>(?:(?!<\/button>).)*<button/s);
  });

  test("first render: no footer hairline, read rows keep the marker slot without the unread fill", () => {
    const html = render(h(NotificationStack, { inline: true, items: ITEMS, onItemClick: noop, onMarkAll: noop, onViewAll: noop }));
    assert.match(html, /<footer class="_footer_[^"]*"/);
    assert.doesNotMatch(html, /_footerDivided_/, "the hairline shows only once the list scrolls");
    assert.equal((html.match(/_marker_/g) ?? []).length, 3, "every row keeps its 12px marker slot");
    assert.equal((html.match(/_markerUnread_/g) ?? []).length, 2);
  });

  test("CSS: the bell panel caps at 32rem and scrolls under fixed header and footer; times fit their content", async () => {
    const { readFileSync } = await import("node:fs");
    const css = readFileSync(new URL("../ui/NotificationStack/NotificationStack.module.css", import.meta.url), "utf8");
    assert.match(css, /--notifications-max-height: 32rem;/);
    assert.match(css, /\.popoverPanel \.panel \{[^}]*max-height: var\(--notifications-max-height\);/);
    assert.match(css, /\.body \{[^}]*min-height: 0;[^}]*overflow-y: auto;/);
    assert.match(css, /\.footerDivided \{\s*border-block-start-color: var\(--border-faint\);/);
    assert.match(css, /\.marker \{[^}]*border: var\(--border-width-thin\) solid transparent;/);
    assert.match(css, /\.time \{[^}]*min-width: var\(--space-10\);[^}]*white-space: nowrap;/);
  });

  test("the bell is named with the unread count", () => {
    const html = render(h(NotificationStack, { items: ITEMS }));
    assert.match(html, /aria-label="Notifications, 2 unread"/);
  });
});

describe("CommentThread mentions", () => {
  test("splitMentions marks known full names only", () => {
    const parts = splitMentions("@Daniel Okafor the card failed. @Mara call me", ["Daniel Okafor", "Priya Shah"]);
    assert.deepEqual(
      parts.filter((p) => p.mention).map((p) => p.text),
      ["@Daniel Okafor"],
    );
    assert.equal(parts.map((p) => p.text).join(""), "@Daniel Okafor the card failed. @Mara call me");
  });

  test("mentionQuery reads the @word before the caret", () => {
    assert.deepEqual(mentionQuery("Card is on file. @P", 19), { start: 17, query: "P" });
    assert.deepEqual(mentionQuery("@Priya S", 8), { start: 0, query: "Priya S" });
    assert.equal(mentionQuery("mail me at a@b.co", 17), null);
    assert.equal(mentionQuery("no mention", 10), null);
  });

  test("matchMembers matches the start of any word", () => {
    assert.deepEqual(matchMembers(MEMBERS, "p").map((m) => m.id), ["p", "n"]);
    assert.deepEqual(matchMembers(MEMBERS, "ngu").map((m) => m.id), ["n"]);
    assert.equal(matchMembers(MEMBERS, "").length, 2);
  });

  test("renders mentions as styled spans, Reply as a Button, and the composer as a combobox with members", () => {
    const comments = [
      { id: "c1", author: PRIYA, createdAt: "Nov 20, 09:12", body: "@Daniel Okafor can you check?" },
      { id: "c2", author: DANIEL, createdAt: "Nov 20, 10:03", body: "Yes.", parentId: "c1" },
    ];
    const html = render(h(CommentThread, { comments, members: MEMBERS, currentUserId: "p", value: "", onValueChange: noop, onSubmit: noop, onReply: noop, onEdit: noop, onDelete: noop }));
    assert.match(html, /<span class="[^"]*mention[^"]*">@Daniel Okafor<\/span>/);
    assert.equal((html.match(/data-action="reply"/g) ?? []).length, 1, "one Reply per top-level thread");
    // Reply is described by the author's name, so it says whom it replies to.
    const describedBy = html.match(/data-action="reply"[^>]*aria-describedby="([^"]+)"|aria-describedby="([^"]+)"[^>]*data-action="reply"/);
    assert.ok(describedBy, "Reply has aria-describedby");
    const id = describedBy[1] ?? describedBy[2];
    assert.match(html, new RegExp(`id="${id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"[^>]*>Priya Shah<`));
    assert.match(html, /role="combobox"/);
    assert.match(html, /aria-label="More actions on your comment"/);
    assert.match(html, /to send/);
  });

  test("polish: Reply above the replies, md and sm avatars, thread line, Send IconButton, your Avatar and a Kbd sm hint", () => {
    const comments = [
      { id: "c1", author: PRIYA, createdAt: "Nov 20, 09:12", body: "Can you check?" },
      { id: "c2", author: DANIEL, createdAt: "Nov 20, 10:03", body: "Yes.", parentId: "c1" },
      { id: "c3", author: PRIYA, createdAt: "Nov 20, 10:26", body: "Holding.", parentId: "c1", edited: true },
    ];
    const props = { title: "Invoice INV-1842", comments, members: MEMBERS, currentUserId: "p", value: "", onValueChange: noop, onSubmit: noop, onReply: noop };
    const html = render(h(CommentThread, props));
    const reply = html.indexOf('data-action="reply"');
    const replies = html.indexOf('aria-label="Replies to Priya Shah"');
    assert.ok(reply > 0 && replies > reply, "Reply sits under the question, above its replies");
    assert.match(html, /class="[^"]*_line_[^"]*" aria-hidden="true"/, "the thread line is decorative");
    assert.match(html, /Holding\. <span class="[^"]*edited[^"]*">\(edited\)<\/span>/, "(edited) ends the body");
    assert.doesNotMatch(html, /· edited/);
    assert.match(html, />3 comments</);
    assert.doesNotMatch(html, />· 3 comments</);
    assert.match(html, /aria-label="Comment"/, "Send is an IconButton named Comment");
    assert.doesNotMatch(html, />Comment<\/button>|>Sending…</);
    assert.match(html, /composerAvatar/, "your Avatar leads the composer");
    assert.match(html, /hintIndent/);
    const unknown = render(h(CommentThread, { ...props, currentUserId: "nobody" }));
    assert.doesNotMatch(unknown, /composerAvatar/, "no Avatar when you are not found");
    assert.doesNotMatch(unknown, /hintIndent/);
  });
});

describe("CommentsPanel follow-up", () => {
  let CommentsPanel;
  let panelPlacement;
  const THREADS = [
    { id: "t1", title: "Card declined", context: "INV-1842", preview: "Holding.", count: 3, updatedAt: "Nov 20, 10:26" },
    { id: "t2", title: "Due date", preview: "Moved.", count: 1, updatedAt: "Nov 14, 11:05", resolved: true },
  ];
  before(async () => {
    ({ CommentsPanel, panelPlacement } = await import("../dist/ui/CommentsPanel/CommentsPanel.js"));
  });

  test("the open thread's meta line leads with its context", () => {
    const html = render(h(CommentsPanel, { inline: true, threads: THREADS, open: true, onOpenChange: noop, selectedId: "t1", onSelect: noop }));
    assert.match(html, />INV-1842 · 3 comments<span class="[^"]*srOnly[^"]*"> · Open<\/span></, "Open is said, not shown");
    const plain = render(h(CommentsPanel, { inline: true, threads: THREADS, open: true, onOpenChange: noop, selectedId: "t2", onSelect: noop }));
    assert.match(plain, />1 comment · Resolved</);
  });

  test("inline is a complementary region named by label", () => {
    const html = render(h(CommentsPanel, { inline: true, threads: THREADS, open: true, onOpenChange: noop, onSelect: noop }));
    assert.match(html, /role="complementary"[^>]*aria-label="Comments"|aria-label="Comments"[^>]*role="complementary"/);
  });

  test("inline=\"auto\" renders the trigger and no docked panel on the server (narrow markup)", () => {
    const html = render(h(CommentsPanel, { inline: "auto", threads: THREADS, open: true, onOpenChange: noop, onSelect: noop }));
    assert.doesNotMatch(html, /role="complementary"/);
    assert.match(html, />Comments</);
    assert.match(html, />1 open</);
  });

  test("inline=\"auto\" with open={true} renders no Drawer or docked panel on the server", () => {
    const html = render(h(CommentsPanel, { inline: "auto", threads: THREADS, open: true, onOpenChange: noop, selectedId: "t1", onSelect: noop }));
    assert.doesNotMatch(html, /role="dialog"/);
    assert.doesNotMatch(html, /role="complementary"/);
    assert.doesNotMatch(html, /INV-1842 · 3 comments/, "the open thread is not rendered before the query resolves");
  });

  const PEOPLE_THREADS = [
    {
      id: "p1",
      anchor: "Line 2",
      title: "API calls over 2M",
      preview: "Should this be $0.11?",
      count: 2,
      updatedAt: "Nov 19, 16:40",
      lastAuthor: { name: "Sam Ortiz", initials: "SO" },
      participants: [{ name: "Daniel Okafor" }, { name: "Sam Ortiz" }],
    },
  ];

  test("a thread with people leads with the last author, the anchor in mono and the participants", () => {
    const html = render(h(CommentsPanel, { inline: true, threads: PEOPLE_THREADS, open: true, onOpenChange: noop, onSelect: noop }));
    assert.match(html, /data-nistha="avatar"|_avatar_|role="img"/);
    assert.match(html, /threadAuthor[^"]*">Sam Ortiz</);
    assert.match(html, /threadAnchor[^"]*">Line 2</);
    assert.ok(html.indexOf(">Line 2<") < html.indexOf(">API calls over 2M"), "anchor sits before the title");
    assert.match(html, />With Daniel Okafor, Sam Ortiz\. </, "participants are named in words");
    assert.match(html, /threadMeta[^"]*">2 comments</);
  });

  test("a thread without people renders no avatars and keeps the count · time caption", () => {
    const html = render(h(CommentsPanel, { inline: true, threads: THREADS, open: true, onOpenChange: noop, onSelect: noop }));
    assert.doesNotMatch(html, /threadAvatar|threadAuthor|role="group"/);
    assert.match(html, />3 comments · <time/);
  });

  test("the docked header has no icon or open count", () => {
    const html = render(h(CommentsPanel, { inline: true, threads: THREADS, open: true, onOpenChange: noop, onSelect: noop }));
    const header = html.slice(html.indexOf("<header"), html.indexOf("</header>"));
    assert.doesNotMatch(header, /lucide-message-circle|1 open/);
  });

  test("the sort menu shows only with onSortChange", () => {
    const without = render(h(CommentsPanel, { inline: true, threads: THREADS, open: true, onOpenChange: noop, onSelect: noop }));
    assert.doesNotMatch(without, /aria-label="Sort threads"/);
    const withSort = render(h(CommentsPanel, { inline: true, threads: THREADS, open: true, onOpenChange: noop, onSelect: noop, sort: "document", onSortChange: noop }));
    assert.match(withSort, /aria-label="Sort threads"/);
  });

  test("the Drawer opens at md (384)", async () => {
    const { readFile } = await import("node:fs/promises");
    const src = await readFile(new URL("../ui/CommentsPanel/CommentsPanel.tsx", import.meta.url), "utf8");
    assert.match(src, /<Drawer[\s\S]*?side="right"\s+size="md"/);
  });

  test("panelPlacement waits for the client in auto mode, then docks wide and drawers narrow", () => {
    // Server and hydration (first client snapshot): trigger only, whatever the width.
    assert.deepEqual(panelPlacement({ inline: "auto", open: true, wide: false, ready: false }), { docked: false, drawer: false });
    assert.deepEqual(panelPlacement({ inline: "auto", open: true, wide: true, ready: false }), { docked: false, drawer: false });
    // Resolved.
    assert.deepEqual(panelPlacement({ inline: "auto", open: true, wide: true, ready: true }), { docked: true, drawer: false });
    assert.deepEqual(panelPlacement({ inline: "auto", open: false, wide: true, ready: true }), { docked: false, drawer: false });
    assert.deepEqual(panelPlacement({ inline: "auto", open: true, wide: false, ready: true }), { docked: false, drawer: true });
    // The boolean paths do not wait.
    assert.deepEqual(panelPlacement({ inline: true, open: false, wide: false, ready: false }), { docked: true, drawer: false });
    assert.deepEqual(panelPlacement({ inline: false, open: true, wide: true, ready: false }), { docked: false, drawer: true });
  });
});

describe("CommentThread beforeComposer", () => {
  const comments = [{ id: "c1", author: PRIYA, createdAt: "Nov 20, 09:12", body: "Looks good." }];
  const base = { comments, value: "", onValueChange: noop, onSubmit: noop };

  test("renders between the thread and the composer", () => {
    const html = render(h(CommentThread, { ...base, title: "Comments", beforeComposer: h("p", { id: "slot" }, "Comment on") }));
    const list = html.indexOf("Looks good.");
    const slot = html.indexOf('id="slot"');
    const composer = html.indexOf("<textarea");
    assert.ok(list > -1 && slot > list && composer > slot);
  });

  test("left out, nothing extra renders", () => {
    assert.ok(!render(h(CommentThread, base)).includes('id="slot"'));
  });
});
