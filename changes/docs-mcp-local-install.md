### Changed

- **MCP setup snippets run the kit installed in your app.** The READMEs, getting-started guide and site now start the server with `node` from the app's `node_modules`, the same as `npx agentic-ds-kit init`, so agents never read a different version. If you set it up with `npx -y agentic-ds-kit mcp`, swap in the new snippet. Monorepos that hoist the kit have their own path.
