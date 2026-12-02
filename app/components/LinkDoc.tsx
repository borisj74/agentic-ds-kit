"use client";

import { Badge, Link } from "agentic-ds-kit";
import { ArrowRight } from "lucide-react";
import { CodeBlock } from "./CodeBlock";
import styles from "./ComponentDoc.module.css";
import { DocNotes } from "./DocNotes";

export function LinkDoc() {
  return (
    <div>
      <header className={styles.hero}>
        <h2 className={styles.heroTitle}>Link</h2>
        <p className={styles.lede}>
          Text that navigates. Inline inside a sentence, standalone on its own line, a chip for an
          announcement, or external when it leaves the app. For actions, use Button.
        </p>
      </header>

      <section className={styles.master} aria-labelledby="link-master">
        <div className={styles.masterHeader}>
          <h2 id="link-master" className={styles.masterTitle}>
            Master
          </h2>
          <p className={styles.masterSummary}>An inline link keeps the sentence&apos;s type and stays underlined.</p>
        </div>
        <div role="tabpanel" aria-label="Preview">
          <div className={styles.layout}>
            <div className={styles.canvas}>
              <p className={styles.usageBody}>
                Read the <Link href="#billing-guide">billing guide</Link> before you change a plan.
              </p>
            </div>
          </div>
          <DocNotes>
            <div>
              <h3 className={styles.usageTitle}>Usage</h3>
              <p className={styles.usageBody}>
                The link text says where it goes. Pass <code>linkAs</code> (for example Next.js
                Link) for client-side routing.
              </p>
            </div>
            <CodeBlock code={'<p>Read the <Link href="/docs/billing">billing guide</Link> first.</p>'} />
          </DocNotes>
        </div>
      </section>

      <section className={styles.example}>
        <h2 className={styles.exampleTitle}>Standalone</h2>
        <div className={styles.exampleCanvas}>
          <Link href="#team" variant="standalone">
            Manage team
          </Link>
        </div>
        <CodeBlock code={'<Link href="/settings/team" variant="standalone">Manage team</Link>'} />
      </section>

      <section className={styles.example}>
        <h2 className={styles.exampleTitle}>External</h2>
        <div className={styles.exampleCanvas}>
          <p className={styles.usageBody}>
            Check the <Link href="https://example.com/status" external>status page</Link> for incidents.
          </p>
          <Link href="https://example.com/changelog" variant="standalone" external>
            Changelog
          </Link>
        </div>
        <CodeBlock
          code={
            '<Link href="https://status.example.com" external>status page</Link>\n<Link href="https://example.com/changelog" variant="standalone" external>Changelog</Link>'
          }
        />
      </section>

      <section className={styles.example}>
        <h2 className={styles.exampleTitle}>Chip above a hero title</h2>
        <div className={styles.exampleCanvas}>
          <div className={styles.previewPage}>
            <Link
              href="#changelog"
              variant="chip"
              aria-label="New: Dashboard 2.0 is here, read the changelog"
            >
              <Badge tone="brand" size="md">
                New
              </Badge>
              Dashboard 2.0 is here
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <p className={styles.heroTitle}>Every billing run, in one place</p>
          </div>
        </div>
        <CodeBlock
          code={
            '<Link href="/changelog" variant="chip" aria-label="New: Dashboard 2.0 is here, read the changelog">\n  <Badge tone="brand" size="md">New</Badge>\n  Dashboard 2.0 is here\n  <ArrowRight size={16} aria-hidden="true" />\n</Link>\n<h1>Every billing run, in one place</h1>'
          }
        />
      </section>

      <section className={styles.example}>
        <h2 className={styles.exampleTitle}>Chip: changelog</h2>
        <div className={styles.exampleCanvas}>
          <Link href="#changelog" variant="chip">
            <Badge tone="neutral" size="md">
              v0.31
            </Badge>
            See what changed
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
        <CodeBlock
          code={
            '<Link href="/changelog" variant="chip">\n  <Badge tone="neutral" size="md">v0.31</Badge>\n  See what changed\n  <ArrowRight size={16} aria-hidden="true" />\n</Link>'
          }
        />
      </section>

      <section className={styles.example}>
        <h2 className={styles.exampleTitle}>Chip: external</h2>
        <div className={styles.exampleCanvas}>
          <Link href="https://example.com/status" variant="chip" external>
            <Badge tone="success" size="md" icon="CircleCheck">
              Live
            </Badge>
            Status page
          </Link>
        </div>
        <CodeBlock
          code={
            '<Link href="https://status.example.com" variant="chip" external>\n  <Badge tone="success" size="md" icon="CircleCheck">Live</Badge>\n  Status page\n</Link>'
          }
        />
      </section>

      <section className={styles.example}>
        <h2 className={styles.exampleTitle}>Chip in a narrow space</h2>
        <div className={styles.exampleCanvas}>
          <div className={styles.previewNarrow}>
            <Link href="#usage-billing" variant="chip">
              <Badge tone="brand" size="md">
                New
              </Badge>
              Usage-based billing now supports tiered and volume pricing
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
        <CodeBlock
          code={
            '<Link href="/changelog/usage-billing" variant="chip">\n  <Badge tone="brand" size="md">New</Badge>\n  Usage-based billing now supports tiered and volume pricing\n  <ArrowRight size={16} aria-hidden="true" />\n</Link>'
          }
        />
      </section>
    </div>
  );
}
