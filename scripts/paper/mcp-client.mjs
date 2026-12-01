// A minimal MCP client for the local Paper server (`paper mcp`, stdio, newline-delimited
// JSON-RPC). Node built-ins only. It needs the Paper desktop app running and signed in, so the
// scripts that use it run on a designer's machine, not in CI.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

export function paperBin() {
  return process.env.PAPER_BIN || join(homedir(), ".paper", "bin", "paper");
}

export function paperAvailable() {
  return existsSync(paperBin());
}

/** Starts `paper mcp` and returns { call(tool, args), close() }. */
export async function connectPaper({ timeoutMs = 60_000 } = {}) {
  const bin = paperBin();
  if (!existsSync(bin)) {
    throw new Error(`Paper MCP not found at ${bin}. Install Paper desktop or set PAPER_BIN.`);
  }
  const child = spawn(bin, ["mcp"], { stdio: ["pipe", "pipe", "pipe"] });
  let buffer = "";
  let nextId = 1;
  const waiting = new Map();
  let stderr = "";

  child.stderr.on("data", (chunk) => {
    stderr += chunk.toString();
  });
  child.stdout.on("data", (chunk) => {
    buffer += chunk.toString();
    let newline;
    while ((newline = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, newline).trim();
      buffer = buffer.slice(newline + 1);
      if (!line) continue;
      let message;
      try {
        message = JSON.parse(line);
      } catch {
        continue;
      }
      if (message.id != null && waiting.has(message.id)) {
        const { resolve, reject, timer } = waiting.get(message.id);
        clearTimeout(timer);
        waiting.delete(message.id);
        if (message.error) reject(new Error(message.error.message || JSON.stringify(message.error)));
        else resolve(message.result);
      }
    }
  });
  child.on("exit", (code) => {
    for (const { reject, timer } of waiting.values()) {
      clearTimeout(timer);
      reject(new Error(`paper mcp exited (${code}). ${stderr.trim()}`));
    }
    waiting.clear();
  });

  const request = (method, params) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      const timer = setTimeout(() => {
        waiting.delete(id);
        reject(new Error(`Paper MCP timed out on ${method}`));
      }, timeoutMs);
      waiting.set(id, { resolve, reject, timer });
      child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id, method, params })}\n`);
    });

  await request("initialize", {
    protocolVersion: "2025-06-18",
    capabilities: {},
    clientInfo: { name: "kit-paper-scripts", version: "1.0.0" },
  });
  child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" })}\n`);

  return {
    /** Calls a Paper tool and returns the parsed JSON of its last text block. */
    async call(tool, args) {
      const result = await request("tools/call", { name: tool, arguments: args });
      if (result?.isError) {
        const text = (result.content || []).map((c) => c.text).join(" ");
        throw new Error(`Paper ${tool} failed: ${text}`);
      }
      const texts = (result?.content || []).filter((c) => c.type === "text").map((c) => c.text);
      for (let i = texts.length - 1; i >= 0; i -= 1) {
        try {
          return JSON.parse(texts[i]);
        } catch {
          // keep looking
        }
      }
      return texts.join("\n");
    },
    close() {
      child.stdin.end();
      child.kill();
    },
  };
}
