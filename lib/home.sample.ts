import type { AccordionItem, LinkListItem } from "agentic-ds-kit";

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
  /** One sentence under the headline, in this group's words. */
  line: string;
  cta: { label: string; href: string };
};

/** From the research doc's "Message per audience" table: one lens on the same screen each. */
export const AUDIENCES: Audience[] = [
  {
    id: "designers",
    label: "Designers",
    headline: "The design system sets the rules. Agents follow them",
    line: "Pick a theme and the screen repaints from tokens. Agents build on the same ones",
    cta: { label: "Open the theme studio", href: "/theme" },
  },
  {
    id: "engineers",
    label: "Engineers",
    headline: "One command. Components your agent already knows",
    line: "Import the screen, pass your data, and let review --score check it before it ships",
    cta: { label: "Set up the kit", href: "/get-started" },
  },
  {
    id: "pms",
    label: "Product",
    headline: "Go from idea to a real screen without waiting for a sprint",
    line: "Describe it in plain words. The agent starts from a finished screen, not a blank page",
    cta: { label: "Start from a working screen", href: "/start-here" },
  },
];

/** The engineer lens: the code that renders the screen the agents build (props from its contract). */
export const LENS_CODE = `import { AgentChatWorkspaceScreen } from "agentic-ds-kit";

export default function CollectionsPage() {
  return (
    <AgentChatWorkspaceScreen
      conversations={chats}
      messages={messages}
      plan={plan}
      onApprove={approve}
      onDeny={deny}
    />
  );
}`;

/** The product manager lens: a plain-words prompt for the screen the agents build. */
export const LENS_PROMPT =
  "Build a collections workspace with agentic-ds-kit: our chats on the left, the agent's plan and approvals in the middle, the customer's case file on the right.";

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
      { id: "agents", label: "AGENTS.md", href: `${GITHUB_URL}/blob/main/packages/kit/AGENTS.md`, external: true },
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
