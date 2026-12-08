"use client";

import Link from "next/link";
import { Badge, Breadcrumb } from "agentic-ds-kit";
import { LayoutsDemo } from "../_components/LayoutsDemo";
import { PatternPreview } from "../_components/PatternPreview";
import { RelatedCards } from "../_components/Related";
import { usePreviewState } from "../_components/usePreviewState";
import { CodeBlock } from "../components/CodeBlock";
import { PATTERN_BLURBS, PATTERN_VIEWS, isScreenSlug, type ScreenSlug } from "@/lib/pattern-screens";
import { patternPrompt } from "@/lib/pattern-prompt";
import { PATTERN_ITEMS, type PatternSlug } from "@/lib/playground-nav";
import { PATTERN_CONTRACTS, isDeprecatedPattern } from "@/lib/pattern-contracts";
import { relatedFor } from "@/lib/related";
import styles from "./patterns.module.css";
import playground from "../playground.module.css";
import { DocPage } from "../_components/DocPage";

function List({ items }: { items?: string[] }) {
  if (!items?.length) return null;
  return (
    <ul className={styles.list}>
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

export function PatternsView({ slug, view }: { slug: PatternSlug; view?: string }) {
  const title = PATTERN_ITEMS.find((item) => item.slug === slug)?.label ?? "Patterns";
  const crumbs = [{ label: "Patterns", href: "/patterns" }, { label: title }];

  if (!isScreenSlug(slug)) {
    // Layouts is not a pattern: kit components composed in place, no add command.
    return (
      <DocPage>
        <div className={styles.article}>
          <Breadcrumb items={crumbs} />
          <h1 className={playground.pageTitle}>{title}</h1>
          <p className={playground.pageLead}>
            Top bar and side nav composed from kit components. No pattern needed: these need only the package.
          </p>
          <CodeBlock code={`import { AppHeader, Button, Drawer, PageHeader, SideNav } from "agentic-ds-kit";`} />
          <LayoutsDemo titleClassName={styles.sectionTitle} />
        </div>
      </DocPage>
    );
  }

  return <ScreenPatternView slug={slug} title={title} crumbs={crumbs} initialView={view} />;
}

/**
 * A screen pattern's page, one per pattern: header, the preview with its state tabs, then
 * install, usage and the contract's lines.
 */
function ScreenPatternView({
  slug,
  title,
  crumbs,
  initialView,
}: {
  slug: ScreenSlug;
  title: string;
  crumbs: { label: string; href?: string }[];
  initialView?: string;
}) {
  const views = PATTERN_VIEWS[slug];
  // ?state=<id> keeps the link shareable; back and forward step through the states picked.
  const [view, pick] = usePreviewState(
    views.map((item) => item.id),
    initialView,
  );

  const contract = PATTERN_CONTRACTS[slug];
  const related = relatedFor("pattern", slug);
  const usage = [contract.import, "", contract.snippet].filter((line) => line !== undefined).join("\n");

  return (
    <DocPage>
      <article className={styles.article}>
        <Breadcrumb items={crumbs} />
        {isDeprecatedPattern(slug) ? (
          <div className={`${styles.chips} ${playground.screenTag}`}>
            <Badge size="sm" tone="warning" appearance="soft">
              deprecated
            </Badge>
          </div>
        ) : null}
        <h1 className={playground.pageTitle}>{title}</h1>
        <p className={playground.pageLead}>{PATTERN_BLURBS[slug]}</p>

        <div className={styles.previewAnchor}>
          <PatternPreview
            slug={slug}
            title={title}
            addCommand={contract.add}
            prompt={patternPrompt(title, contract, "default")}
            cursorPrompt={patternPrompt(title, contract, "cursor")}
            usage={usage}
            contract={JSON.stringify(contract, null, 2)}
            view={view}
            onViewChange={pick}
          />
        </div>

        <section className={styles.section} aria-labelledby={`${slug}-install`}>
          <h2 id={`${slug}-install`} className={styles.sectionTitle}>
            Install
          </h2>
          <p className={playground.body}>{contract.copyNote?.replace(/`/g, "")}</p>
          <CodeBlock code={contract.add} label="Install command" />
          {contract.requires?.length ? (
            <p className={playground.body}>
              Also copies{" "}
              {contract.requires.map((id, index) => (
                <span key={id}>
                  {index ? ", " : null}
                  <code>{id}</code>
                </span>
              ))}{" "}
              beside it, which this pattern builds on (kept if you already have it).
            </p>
          ) : null}
        </section>

        <section className={styles.section} aria-labelledby={`${slug}-usage`}>
          <h2 id={`${slug}-usage`} className={styles.sectionTitle}>
            Usage
          </h2>
          <CodeBlock code={usage} label="Usage code" />
        </section>

        <section className={styles.section} aria-labelledby={`${slug}-must`}>
          <h2 id={`${slug}-must`} className={styles.sectionTitle}>
            What a copy keeps
          </h2>
          <p className={playground.body}>The contract&rsquo;s must lines: the kit look and accessibility. Ask before breaking one.</p>
          <List items={contract.must} />
        </section>

        <section className={styles.section} aria-labelledby={`${slug}-defaults`}>
          <h2 id={`${slug}-defaults`} className={styles.sectionTitle}>
            Defaults you can change
          </h2>
          <List items={contract.defaults} />
        </section>

        {contract.contains?.length ? (
          <section className={styles.section} aria-labelledby={`${slug}-built`}>
            <h2 id={`${slug}-built`} className={styles.sectionTitle}>
              Built from
            </h2>
            <ul className={styles.chips}>
              {contract.contains.map((id) => (
                <li key={id}>
                  <Link href={`/components/${id}`} className={styles.chip}>
                    {id}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {related.length > 0 ? (
          <section className={styles.section} aria-labelledby={`${slug}-related`}>
            <h2 id={`${slug}-related`} className={styles.sectionTitle}>
              Related
            </h2>
            <RelatedCards links={related} />
          </section>
        ) : null}
      </article>
    </DocPage>
  );
}
