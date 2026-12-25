import type { Metadata } from "next";
import { Section, Table } from "agentic-ds-kit";
import kitPackage from "agentic-ds-kit/package.json";
import { CodeBlock } from "../components/CodeBlock";
import playground from "../playground.module.css";
import { canonical } from "@/lib/site";
import { describe } from "@/lib/seo";
import { DocPage } from "../_components/DocPage";

const VERSION = kitPackage.version;

const CURSOR = `{
  "mcpServers": {
    "agentic-ds-kit": {
      "command": "node",
      "args": ["\${workspaceFolder}/node_modules/agentic-ds-kit/bin/agentic-ds-kit.mjs", "mcp"]
    }
  }
}`;

const CLAUDE = `claude mcp add --scope project agentic-ds-kit -- node '\${CLAUDE_PROJECT_DIR:-.}/node_modules/agentic-ds-kit/bin/agentic-ds-kit.mjs' mcp`;

const HOISTED = `\${workspaceFolder}/../../node_modules/agentic-ds-kit/bin/agentic-ds-kit.mjs
\${CLAUDE_PROJECT_DIR:-.}/../../node_modules/agentic-ds-kit/bin/agentic-ds-kit.mjs`;

const TOOL_COLUMNS = [
  { key: "tool", header: "Tool", emphasis: true },
  { key: "args", header: "Arguments" },
  { key: "returns", header: "Returns" },
] as const;

const TOOL_ROWS = [
  {
    tool: "list_components",
    args: "detail, kind, limit, offset; all optional",
    returns: "Summary rows (id, name, kind for blocks and screens, level, short purpose) by default; detail full adds category and the whole purpose",
  },
  {
    tool: "get_component",
    args: "name",
    returns: "Props, variants, must and doNot rules, tokens used, an import line, and a usage example",
  },
  {
    tool: "search_components",
    args: "query",
    returns: "Components whose name, purpose, or contract keywords match",
  },
  {
    tool: "get_tokens",
    args: "group, detail, limit, offset; all optional",
    returns: "Semantic tokens with name and value (dark too for color); detail full adds the usage notes",
  },
  {
    tool: "list_patterns",
    args: "none",
    returns: "Pattern id, description, and npx agentic-ds-kit add <id>",
  },
  {
    tool: "get_pattern",
    args: "id",
    returns: "Description, the add command, and the pattern's must and defaults",
  },
  {
    tool: "get_rules",
    args: "none",
    returns: "AGENTS.md from this install, including the page-layout grid rule",
  },
  {
    tool: "questions",
    args: "options, detail, limit, offset; all optional",
    returns: "The same option list as npx agentic-ds-kit questions; detail summary keeps id, label and kind",
  },
  {
    tool: "review_ui",
    args: "path, or code and filename",
    returns: "The same findings and counts as npx agentic-ds-kit review; code with filename checks a draft that is not saved",
  },
  {
    tool: "inspect_ui",
    args: "url, or html and name",
    returns: "The same result as npx agentic-ds-kit inspect: kit pieces on a rendered page by level, and landmark problems",
  },
];

export const metadata: Metadata = {
  ...canonical("/mcp"),
  title: "MCP",
  ...describe(
    "Connect the read-only Nistha MCP server to Cursor or Claude Code so your coding agent can look up components, contracts and patterns.",
  ),
};

export default function McpPage() {
  return (
    <DocPage>
      <h1 className={playground.pageTitle}>MCP</h1>
      <p className={playground.pageLead}>
        A local MCP server ships in the kit, version {VERSION}. Agents query the installed
        contracts, tokens, patterns, and rules over stdio. Answers come from that install, so they
        match the version you have.
      </p>

      <Section
        title="Cursor"
        description="Run npm install first, then save this as .cursor/mcp.json in the app root."
      >
        <div className={playground.stack}>
          <CodeBlock code={CURSOR} />
          <p className={playground.body}>
            This starts the kit installed in your app, so the version always matches. The server is
            read-only. It does not edit files, and only inspect_ui calls the network, to fetch the
            page URL you give it.
          </p>
        </div>
      </Section>

      <Section title="Claude Code" description="Run npm install first, then register the same server from the app root.">
        <div className={playground.stack}>
          <CodeBlock code={CLAUDE} />
          <p className={playground.body}>
            This writes .mcp.json, the same server npx agentic-ds-kit init sets up. Keep the single
            quotes, so your shell leaves the variable for Claude Code to fill in. Start claude from
            the app root and approve the server when it asks. Upgrade the package and the next
            session reads the new contracts.
          </p>
        </div>
      </Section>

      <Section
        title="Monorepos"
        description="If your package manager hoists the kit to the repo root, point the path at that copy."
      >
        <div className={playground.stack}>
          <CodeBlock code={HOISTED} />
          <p className={playground.body}>
            These paths are for an app in apps/web: the first is for Cursor, the second for Claude
            Code. If you open the repo root instead, put the config there and use the Cursor or
            Claude Code setup unchanged.
          </p>
        </div>
      </Section>

      <Section
        title="Tools"
        description="Ten read-only tools. questions takes the same options as the CLI: only, group, overlay, none, useWhen, notWhen, askStyle, and enums. Pass the overlay as an object, not a file path."
      >
        <Table columns={[...TOOL_COLUMNS]} rows={TOOL_ROWS} caption="MCP tools" />
      </Section>
    </DocPage>
  );
}
