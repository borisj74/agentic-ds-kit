import type { AccordionItem, LinkListItem } from "agentic-ds-kit";
import { SITE_URL } from "./site";

/**
 * Words and links for the docs home page (app/page.tsx). Counts are not here: they come from
 * lib/home-counts.ts. Every internal link opens a docs page.
 */

export const GITHUB_URL = "https://github.com/borisj74/agentic-ds-kit";
export const INSTALL_COMMAND = "npx agentic-ds-kit init my-app";

/** The top bar's links. The Drawer shows the same list below lg. */
export const NAV_LINKS = [
  { id: "components", label: "Components", href: "/components" },
  { id: "blocks", label: "Blocks", href: "/blocks" },
  { id: "patterns", label: "Patterns", href: "/patterns" },
  { id: "screens", label: "Screens", href: "/screens" },
  { id: "mcp", label: "MCP", href: "/mcp" },
];

export type AudienceId = "designers" | "engineers" | "pms";

export type Audience = {
  id: AudienceId;
  label: string;
  headline: string;
  points: string[];
  cta: { label: string; href: string };
};

/** From the research doc's "Message per audience" table. */
export const AUDIENCES: Audience[] = [
  {
    id: "designers",
    label: "Designers",
    headline: "The design system sets the rules. Agents follow them.",
    points: [
      "Semantic tokens carry your colour, type and spacing into every screen an agent builds.",
      "Light and dark come from the same tokens, so both stay on brand.",
      "Repaint the whole kit in the theme studio and export one CSS file.",
    ],
    cta: { label: "Open the theme studio", href: "/theme" },
  },
  {
    id: "engineers",
    label: "Engineers",
    headline: "One command. Components your agent already knows.",
    points: [
      "Typed React 19 components with a JSON contract each, MIT licensed.",
      "An MCP server, AGENTS.md and CLAUDE.md so the agent looks things up before it writes.",
      "review --score in CI fails a build that drifts off the system.",
    ],
    cta: { label: "Read getting started", href: "/get-started" },
  },
  {
    id: "pms",
    label: "Product managers",
    headline: "Go from idea to a real screen without waiting for a sprint.",
    points: [
      "Start from a pattern or a whole screen, then ask for changes in plain words.",
      "The agent reads the rules first and says no to shortcuts.",
      "A start-here guide written for people who don't write code.",
    ],
    cta: { label: "Read the start-here guide", href: "/start-here" },
  },
];

const MCP_ARGS = "npx -y agentic-ds-kit mcp";

/** Set up in three steps, one tab per agent. Commands match /mcp and /get-started. */
export const FIRST_PROMPT =
  "Build a billing dashboard with agentic-ds-kit. Read the contracts first, start from the dashboard pattern, and run review --score before you finish.";

export const SETUP_TABS: { id: string; label: string; install: string; connect: { language: string; code: string } }[] = [
  {
    id: "claude",
    label: "Claude Code",
    install: INSTALL_COMMAND,
    connect: { language: "bash", code: `claude mcp add agentic-ds-kit -- ${MCP_ARGS}` },
  },
  {
    id: "cursor",
    label: "Cursor",
    install: INSTALL_COMMAND,
    connect: {
      language: ".cursor/mcp.json",
      code: `{\n  "mcpServers": {\n    "agentic-ds-kit": {\n      "command": "npx",\n      "args": ["-y", "agentic-ds-kit", "mcp"]\n    }\n  }\n}`,
    },
  },
  {
    id: "codex",
    label: "Codex",
    install: INSTALL_COMMAND,
    connect: { language: "bash", code: `codex mcp add agentic-ds-kit -- ${MCP_ARGS}` },
  },
];

/** The MCP tools an agent calls, as named in packages/kit/bin/mcp.mjs. */
export const MCP_TOOLS = [
  { id: "get_component", primary: "get_component", secondary: "Reads one contract: props, states, tokens and what not to do." },
  { id: "review_ui", primary: "review_ui", secondary: "Checks files against the kit rules and returns fixes and a score." },
  { id: "inspect_ui", primary: "inspect_ui", secondary: "Lists the kit pieces a running page actually renders." },
];

export const HOME_FAQ: AccordionItem[] = [
  {
    id: "free",
    title: "Is it really free?",
    content: "Yes. Every component, block, pattern, screen and token is MIT licensed. No account, no email, no paid tier.",
  },
  {
    id: "agent",
    title: "Do I have to use a specific coding agent?",
    content:
      "No. Any agent that can read files or call an MCP server works. The contracts are plain JSON, so the agent reads the same rules you do.",
  },
  {
    id: "contract",
    title: "What is a contract?",
    content:
      "A JSON file per component: its props, the states it must handle, the tokens it uses and when to pick it over a neighbour. Agents read it before they write a line.",
  },
  {
    id: "brand",
    title: "Can I use my own brand colours and type?",
    content:
      "Yes. Every part reads semantic tokens, so you change the tokens, not the components. The theme studio exports a CSS file you drop into your app.",
  },
  {
    id: "without",
    title: "Does it work without an agent?",
    content:
      "Yes. It is a normal React component library with tokens and layout classes. The contracts double as documentation for people.",
  },
  {
    id: "needs",
    title: "What does it need to run?",
    content: "React 19 and a bundler that handles CSS imports, such as Next.js 15 or later or Vite. Tokens load with the first import.",
  },
];

/** "Ask an AI about Nistha": each link opens the assistant with a prompt that points at llms.txt. */
const ASK_PROMPT = `Read ${SITE_URL}/llms.txt and tell me what the Nistha design system (agentic-ds-kit) is and how I would use it.`;

export const ASK_AI: LinkListItem[] = [
  { id: "claude", label: "Ask Claude", href: `https://claude.ai/new?q=${encodeURIComponent(ASK_PROMPT)}`, external: true },
  { id: "chatgpt", label: "Ask ChatGPT", href: `https://chatgpt.com/?q=${encodeURIComponent(ASK_PROMPT)}`, external: true },
  {
    id: "perplexity",
    label: "Ask Perplexity",
    href: `https://www.perplexity.ai/search?q=${encodeURIComponent(ASK_PROMPT)}`,
    external: true,
  },
];

export const FOOTER_COLUMNS: { label: string; items: LinkListItem[] }[] = [
  {
    label: "Kit",
    items: [
      { id: "components", label: "Components", href: "/components" },
      { id: "blocks", label: "Blocks", href: "/blocks" },
      { id: "patterns", label: "Patterns", href: "/patterns" },
      { id: "screens", label: "Screens", href: "/screens" },
      { id: "tokens", label: "Tokens", href: "/foundations" },
    ],
  },
  {
    label: "For AI",
    items: [
      { id: "llms", label: "llms.txt", href: "/llms.txt" },
      { id: "mcp", label: "MCP server", href: "/mcp" },
      { id: "agents", label: "AGENTS.md", href: "/get-started" },
      { id: "fit", label: "Contract fit", href: "/contract-fit" },
    ],
  },
  {
    label: "Project",
    items: [
      { id: "start", label: "Start here", href: "/start-here" },
      { id: "get-started", label: "Getting started", href: "/get-started" },
      { id: "github", label: "GitHub", href: GITHUB_URL, external: true },
      { id: "npm", label: "npm", href: "https://www.npmjs.com/package/agentic-ds-kit", external: true },
    ],
  },
];
