#!/usr/bin/env node
/**
 * Runs each kit test file on its own and reports its peak memory, to find a file that climbs.
 *
 *   node scripts/test-memory.mjs                 every test file
 *   node scripts/test-memory.mjs runcost dom     only files whose path contains "runcost" or "dom"
 *   --limit-mb=4096   kill a file whose process tree goes past this RSS (default 4096)
 *   --timeout-s=120   kill a file that runs longer than this (default 120)
 *
 * Two numbers per file: the largest single-process peak, exact (each node process records its own
 * maxRSS at exit), and the whole process tree (node --test starts a child per file), sampled every
 * 200 ms with `ps`, which also catches a process killed before it could record anything. Each file gets the same heap cap and
 * test timeout as `npm test`. Run `npm run build` first: the tests import dist.
 * Exits 1 if any file fails, times out or goes past the limit.
 */
import { execFileSync, spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { heapEnv, testFiles } from "./run-tests.mjs";

const kitRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const flags = Object.fromEntries(
  process.argv
    .slice(2)
    .filter((arg) => arg.startsWith("--"))
    .map((arg) => arg.slice(2).split("=")),
);
const filters = process.argv.slice(2).filter((arg) => !arg.startsWith("--"));
const limitMb = Number(flags["limit-mb"] ?? 4096);
const timeoutS = Number(flags["timeout-s"] ?? 120);

// Every node process in a file's tree loads this and appends "pid maxRSS_kB" to the log as it exits.
const work = mkdtempSync(join(tmpdir(), "kit-test-memory-"));
const preload = join(work, "record-rss.mjs");
writeFileSync(
  preload,
  `import { appendFileSync } from "node:fs";
process.on("exit", () => {
  try {
    appendFileSync(process.env.KIT_TEST_MEMORY_LOG, process.pid + " " + process.resourceUsage().maxRSS + "\\n");
  } catch {}
});
`,
);
process.on("exit", () => rmSync(work, { recursive: true, force: true }));

/** The largest maxRSS (MB) any process recorded in `log`. */
function recordedPeak(log) {
  let text = "";
  try {
    text = readFileSync(log, "utf8");
  } catch {
    return 0;
  }
  const kb = Math.max(0, ...text.trim().split("\n").filter(Boolean).map((line) => Number(line.split(" ")[1]) || 0));
  return Math.round(kb / 1024);
}

/** RSS in MB of `rootPid` and all its descendants, plus the largest single process. */
function treeRss(rootPid) {
  let out;
  try {
    out = execFileSync("ps", ["-axo", "pid=,ppid=,rss="], { encoding: "utf8" });
  } catch {
    return { total: 0, largest: 0 };
  }
  const rows = out
    .trim()
    .split("\n")
    .map((line) => line.trim().split(/\s+/).map(Number));
  const children = new Map();
  const rss = new Map();
  for (const [pid, ppid, kb] of rows) {
    rss.set(pid, kb);
    if (!children.has(ppid)) children.set(ppid, []);
    children.get(ppid).push(pid);
  }
  let total = 0;
  let largest = 0;
  const stack = [rootPid];
  while (stack.length) {
    const pid = stack.pop();
    const kb = rss.get(pid) ?? 0;
    total += kb;
    largest = Math.max(largest, kb);
    stack.push(...(children.get(pid) ?? []));
  }
  return { total: Math.round(total / 1024), largest: Math.round(largest / 1024) };
}

function measure(file) {
  return new Promise((resolve) => {
    const started = Date.now();
    const log = join(work, `${results.length}.log`);
    const env = heapEnv();
    env.NODE_OPTIONS = `${env.NODE_OPTIONS} --import=${pathToFileURL(preload).href}`;
    env.KIT_TEST_MEMORY_LOG = log;
    const child = spawn(process.execPath, ["--test", "--test-force-exit", "--test-timeout=60000", file], {
      cwd: kitRoot,
      env,
      stdio: ["ignore", "pipe", "pipe"],
      detached: true,
    });
    let output = "";
    let oom = false;
    const collect = (chunk) => {
      const text = String(chunk);
      if (/heap out of memory|Reached heap limit/i.test(text)) oom = true;
      output = (output + text).slice(-4000);
    };
    child.stdout.on("data", collect);
    child.stderr.on("data", collect);
    let peak = 0;
    let largest = 0;
    let killed = null;
    const kill = (reason) => {
      killed ??= reason;
      try {
        process.kill(-child.pid, "SIGKILL");
      } catch {
        // Already gone.
      }
    };
    const sampler = setInterval(() => {
      const now = treeRss(child.pid);
      peak = Math.max(peak, now.total);
      largest = Math.max(largest, now.largest);
      if (now.total > limitMb) kill(`over ${limitMb} MB`);
      if (Date.now() - started > timeoutS * 1000) kill(`over ${timeoutS} s`);
    }, 200);
    child.on("exit", (code) => {
      clearInterval(sampler);
      kill(null);
      largest = Math.max(largest, recordedPeak(log));
      peak = Math.max(peak, largest);
      resolve({ file, code, peak, largest, seconds: (Date.now() - started) / 1000, killed, oom, output });
    });
  });
}

const files = testFiles().filter((file) => filters.length === 0 || filters.some((part) => file.includes(part)));
const results = [];
for (const file of files) {
  const result = await measure(file);
  results.push(result);
  const flag = result.killed ?? (result.oom ? "heap out of memory" : result.code !== 0 ? `exit ${result.code}` : "");
  console.log(
    `${String(result.peak).padStart(6)} MB  ${String(result.largest).padStart(6)} MB  ${result.seconds.toFixed(1).padStart(6)} s  ${file}${flag ? `  <- ${flag}` : ""}`,
  );
}

const bad = results.filter((result) => result.killed || result.oom || result.code !== 0);
console.log(`\n${results.length} files. Columns: peak RSS of the process tree (sampled), largest single process (exact), seconds.`);
console.log("Top 5 by peak:");
for (const result of [...results].sort((a, b) => b.peak - a.peak).slice(0, 5)) console.log(`  ${result.peak} MB  ${result.file}`);
if (bad.length) {
  console.log(`\n${bad.length} file(s) failed, timed out or went past the limit:`);
  for (const result of bad) console.log(`\n--- ${result.file}\n${result.output.slice(-1500)}`);
  process.exit(1);
}
