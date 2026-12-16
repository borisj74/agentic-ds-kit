/**
 * PR screenshots: find the blocks, screens and components a pull request changes, then
 * capture each one at 1440×900 and 390×844, light and dark, as full-page PNGs.
 * Used by .github/workflows/pr-screenshots.yml. Playwright is installed by the workflow only.
 *
 *   node scripts/pr-screenshots.mjs detect [--base main]   # writes pr-screenshots/targets.json
 *   node scripts/pr-screenshots.mjs capture                # needs the app at http://127.0.0.1:43123
 *
 * Env:
 *   PR_SCREENSHOTS_TARGETS  comma list that replaces detection, e.g. block:agent-spend,screen:review-queue,component:linechart
 *   PR_SCREENSHOTS_BASE     base branch to diff against (default main); --base wins
 *   PR_SCREENSHOTS_REMOTE   remote that holds the base branch (default origin)
 *   PR_SCREENSHOTS_DIR      output folder (default pr-screenshots)
 *   PR_SCREENSHOTS_URL      app URL (default http://127.0.0.1:43123)
 *   GITHUB_OUTPUT, GITHUB_STEP_SUMMARY  set by GitHub Actions
 */
import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const MAX_TARGETS = 6;
const KINDS = ["screen", "block", "component"];
const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
];
const MODES = ["light", "dark"];

const root = process.cwd();
const outDir = path.resolve(root, process.env.PR_SCREENSHOTS_DIR ?? "pr-screenshots");
const targetsFile = path.join(outDir, "targets.json");
const baseUrl = (process.env.PR_SCREENSHOTS_URL ?? "http://127.0.0.1:43123").replace(/\/$/, "");

/** Lowercase with dashes removed, so AgentSpend, agentspend and agent-spend all compare equal. */
const flat = (value) => value.toLowerCase().replace(/-/g, "");

export function slugsIn(dir) {
  return readdirSync(path.join(root, dir))
    .filter((file) => file.endsWith(".ts") && !file.endsWith(".sample.ts") && !file.endsWith(".test.ts"))
    .map((file) => file.slice(0, -3))
    .filter((slug) => slug !== "index" && slug !== "types");
}

export function bySlugKey(slugs) {
  return new Map(slugs.map((slug) => [flat(slug), slug]));
}

function contractKind(name) {
  const file = path.join(root, "packages/kit/contracts", `${name}.json`);
  if (!existsSync(file)) return undefined;
  try {
    return JSON.parse(readFileSync(file, "utf8")).kind;
  } catch {
    return undefined;
  }
}

/** Maps one changed path to a target, or null when the path is not a UI target. */
export function targetFor(file, { blocks, screens }) {
  let match;

  if ((match = file.match(/^packages\/kit\/ui\/([A-Z][A-Za-z0-9]*)\//))) {
    const name = match[1];
    if (name.endsWith("Screen")) {
      const slug = screens.get(flat(name.slice(0, -"Screen".length)));
      return slug ? { kind: "screen", slug } : { unmapped: file };
    }
    const block = blocks.get(flat(name));
    if (block) return { kind: "block", slug: block };
    return { kind: "component", slug: name.toLowerCase() };
  }

  if ((match = file.match(/^packages\/kit\/contracts\/screens\/([a-z0-9-]+)\.json$/))) {
    const slug = screens.get(flat(match[1]));
    return slug ? { kind: "screen", slug } : { unmapped: file };
  }

  if ((match = file.match(/^packages\/kit\/contracts\/([a-z0-9]+)\.json$/))) {
    const name = match[1];
    if (name === "index") return null;
    const block = blocks.get(name);
    if (block || contractKind(name) === "block") {
      return block ? { kind: "block", slug: block } : { unmapped: file };
    }
    return { kind: "component", slug: name };
  }

  if ((match = file.match(/^lib\/blocks\/([a-z0-9-]+)(?:\.sample)?\.ts$/))) {
    const slug = blocks.get(flat(match[1]));
    return slug ? { kind: "block", slug } : null;
  }

  if ((match = file.match(/^lib\/screens\/([a-z0-9-]+)\.ts$/))) {
    const slug = screens.get(flat(match[1]));
    return slug ? { kind: "screen", slug } : null;
  }

  if ((match = file.match(/^app\/_components\/blocks\/([A-Z][A-Za-z0-9]*)Demo\.tsx$/))) {
    const slug = blocks.get(flat(match[1]));
    return slug ? { kind: "block", slug } : { unmapped: file };
  }

  if ((match = file.match(/^app\/_components\/screens\/([A-Z][A-Za-z0-9]*)Demo\.tsx$/))) {
    const slug = screens.get(flat(match[1]));
    return slug ? { kind: "screen", slug } : { unmapped: file };
  }

  return null;
}

export function parseTargets(list) {
  const targets = [];
  const invalid = [];
  for (const raw of list.split(",").map((item) => item.trim()).filter(Boolean)) {
    const [kind, slug] = raw.split(":");
    if (KINDS.includes(kind) && slug && /^[a-z0-9-]+$/.test(slug)) targets.push({ kind, slug });
    else invalid.push(raw);
  }
  return { targets, invalid };
}

const remote = process.env.PR_SCREENSHOTS_REMOTE ?? "origin";

function changedFiles(base) {
  const out = execFileSync("git", ["diff", "--name-only", `${remote}/${base}...HEAD`], { encoding: "utf8" });
  return out.split("\n").map((line) => line.trim()).filter(Boolean);
}

function arg(name) {
  const index = process.argv.indexOf(name);
  return index === -1 ? undefined : process.argv[index + 1];
}

function summary(markdown) {
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${markdown}\n`);
}

function output(key, value) {
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${key}=${value}\n`);
}

const label = (target) => `${target.kind}:${target.slug}`;

function detect() {
  mkdirSync(outDir, { recursive: true });
  const manual = process.env.PR_SCREENSHOTS_TARGETS?.trim();
  let found = [];
  const unmapped = [];
  let invalid = [];
  let source;

  if (manual) {
    source = "targets input";
    ({ targets: found, invalid } = parseTargets(manual));
  } else {
    const base = arg("--base") ?? process.env.PR_SCREENSHOTS_BASE ?? "main";
    source = `diff against ${remote}/${base}`;
    const maps = { blocks: bySlugKey(slugsIn("lib/blocks")), screens: bySlugKey(slugsIn("lib/screens")) };
    for (const file of changedFiles(base)) {
      const target = targetFor(file, maps);
      if (!target) continue;
      if (target.unmapped) unmapped.push(target.unmapped);
      else found.push(target);
    }
  }

  const unique = [...new Map(found.map((target) => [label(target), target])).values()];
  unique.sort((a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) || a.slug.localeCompare(b.slug));
  const targets = unique.slice(0, MAX_TARGETS);
  const skipped = unique.slice(MAX_TARGETS);

  writeFileSync(targetsFile, `${JSON.stringify({ targets, skipped, unmapped, invalid }, null, 2)}\n`);
  output("has_targets", targets.length > 0 ? "true" : "false");

  console.log(`Targets from ${source}: ${targets.map(label).join(", ") || "none"}`);
  if (skipped.length) console.log(`Skipped (cap ${MAX_TARGETS}): ${skipped.map(label).join(", ")}`);
  if (unmapped.length) console.log(`Unmapped paths: ${unmapped.join(", ")}`);
  if (invalid.length) console.log(`Invalid targets: ${invalid.join(", ")}`);

  const lines = ["## PR screenshots", ""];
  if (!targets.length) {
    console.log("nothing to screenshot");
    lines.push(`Nothing to screenshot (${source}).`);
  }
  if (skipped.length) lines.push(`Skipped over the cap of ${MAX_TARGETS}: ${skipped.map((t) => `\`${label(t)}\``).join(", ")}`, "");
  if (unmapped.length) lines.push(`Changed paths with no matching slug: ${unmapped.map((p) => `\`${p}\``).join(", ")}`, "");
  if (invalid.length) lines.push(`Ignored targets: ${invalid.map((t) => `\`${t}\``).join(", ")}`, "");
  summary(lines.join("\n"));
}

function urlFor(target, mode) {
  if (target.kind === "block") return `${baseUrl}/frame/blocks/${target.slug}?mode=${mode}`;
  if (target.kind === "screen") return `${baseUrl}/frame/screens/${target.slug}?mode=${mode}`;
  return `${baseUrl}/components/${target.slug}`;
}

async function capture() {
  const { targets } = JSON.parse(readFileSync(targetsFile, "utf8"));
  if (!targets.length) {
    console.log("nothing to screenshot");
    return;
  }

  const { chromium } = await import("playwright");
  const browser = await chromium.launch({ headless: true });
  const rows = [];
  let saved = 0;
  let failed = 0;

  try {
    for (const target of targets) {
      if (target.kind === "component") {
        const response = await fetch(urlFor(target, "light"), { method: "HEAD" });
        if (!response.ok) {
          console.log(`${label(target)}: no docs page (${response.status}), skipped`);
          rows.push(`| \`${label(target)}\` | no docs page (${response.status}) |`);
          continue;
        }
      }

      for (const viewport of VIEWPORTS) {
        for (const mode of MODES) {
          const name = `${target.kind}-${target.slug}-${viewport.width}-${mode}.png`;
          const context = await browser.newContext({ viewport, colorScheme: mode, reducedMotion: "reduce" });
          try {
            if (target.kind === "component") {
              await context.addInitScript((value) => {
                try {
                  localStorage.setItem("playground-theme", value);
                } catch {}
              }, mode);
            }
            const page = await context.newPage();
            const response = await page.goto(urlFor(target, mode), { waitUntil: "networkidle", timeout: 60_000 });
            if (!response?.ok()) throw new Error(`HTTP ${response?.status() ?? "no response"}`);
            await page.evaluate(() => document.fonts.ready);
            await page.screenshot({ path: path.join(outDir, name), fullPage: true, animations: "disabled" });
            saved += 1;
            console.log(`saved ${name}`);
            rows.push(`| \`${label(target)}\` | ${name} |`);
          } catch (error) {
            failed += 1;
            console.log(`failed ${name}: ${error.message}`);
            rows.push(`| \`${label(target)}\` | ${name}: failed (${error.message.split("\n")[0]}) |`);
          } finally {
            await context.close();
          }
        }
      }
    }
  } finally {
    await browser.close();
  }

  summary(["| Target | File |", "| --- | --- |", ...rows, "", `${saved} saved, ${failed} failed. Download the **pr-screenshots** artifact from this run.`].join("\n"));
  if (failed > 0 && saved === 0) process.exit(1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const command = process.argv[2];
  if (command === "detect") detect();
  else if (command === "capture") await capture();
  else {
    console.error("Usage: node scripts/pr-screenshots.mjs <detect|capture> [--base <branch>]");
    process.exit(2);
  }
}
