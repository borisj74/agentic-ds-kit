"use client";

import Link from "next/link";
import { Badge, Breadcrumb } from "agentic-ds-kit";
import { BlockExamples } from "../_components/BlockExamples";
import { BlockPreview } from "../_components/BlockPreview";
import { RelatedCards } from "../_components/Related";
import { CodeBlock } from "../components/CodeBlock";
import { DocPageExtras } from "../components/DocPageExtras";
import { blockPrompt } from "@/lib/pattern-prompt";
import { blockDoc, blockDocById, isDeprecatedBlock } from "@/lib/blocks";
import { levelLabel } from "@/lib/component-gallery";
import { componentLabel } from "@/lib/playground-nav";
import { relatedFor } from "@/lib/related";
import styles from "../patterns/patterns.module.css";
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

/** A "Built from" chip: another block links to its block page, anything else to its component page. */
function builtFromLink(id: string): { href: string; label: string } {
  const block = blockDocById(id);
  if (block) return { href: `/blocks/${block.slug}`, label: block.name };
  return { href: `/components/${id}`, label: componentLabel(id) };
}

/** A block's page: preview, when to use it, usage, props and what it is built from. */
export function BlockView({ slug }: { slug: string }) {
  const doc = blockDoc(slug);
  if (!doc) return null;
  const { label: title, name, contract, lead, details, usage } = doc;
  const importLine = `import { ${name} } from "agentic-ds-kit";`;
  const related = relatedFor("block", contract.id);

  return (
    <DocPage>
      <article className={styles.article}>
        <Breadcrumb items={[{ label: "Blocks", href: "/blocks" }, { label: title }]} />
        <div className={`${styles.chips} ${playground.screenTag}`}>
          <Badge size="sm" tone="neutral">
            {contract.category}
          </Badge>
          <Badge size="sm" tone="neutral" appearance="soft">
            {levelLabel(contract.level)}
          </Badge>
          {isDeprecatedBlock(doc) ? (
            <Badge size="sm" tone="warning" appearance="soft">
              deprecated
            </Badge>
          ) : null}
        </div>
        <h1 className={playground.pageTitle}>{title}</h1>
        <p className={playground.pageLead}>{lead}</p>

        <div className={styles.previewAnchor}>
          <BlockPreview
            slug={slug}
            title={title}
            importLine={importLine}
            usage={usage}
            contract={JSON.stringify(contract, null, 2)}
            prompt={blockPrompt(name, contract, "default")}
            cursorPrompt={blockPrompt(name, contract, "cursor")}
            desktopWidth={doc.previewWidth}
          />
        </div>

        <section className={styles.section} aria-labelledby={`${slug}-what`}>
          <h2 id={`${slug}-what`} className={styles.sectionTitle}>
            What a block is
          </h2>
          <p className={playground.body}>
            A block is a kit component for a whole area of a screen, built only from other kit components and tokens. You
            import it like any component; nothing is copied into your app. Put it inside your page&rsquo;s{" "}
            <code>&lt;main&gt;</code>: it brings no header or nav of its own.
          </p>
        </section>

        <section className={styles.section} aria-labelledby={`${slug}-when`}>
          <h2 id={`${slug}-when`} className={styles.sectionTitle}>
            When to use
          </h2>
          <List items={contract.useWhen} />
        </section>

        <section className={styles.section} aria-labelledby={`${slug}-not`}>
          <h2 id={`${slug}-not`} className={styles.sectionTitle}>
            When not to use
          </h2>
          <List items={contract.doNotUseWhen} />
        </section>

        <section className={styles.section} aria-labelledby={`${slug}-usage`}>
          <h2 id={`${slug}-usage`} className={styles.sectionTitle}>
            Usage
          </h2>
          {details ? <p className={playground.body}>{details}</p> : null}
          <CodeBlock code={usage} />
        </section>

        {doc.examples?.length ? (
          <BlockExamples slug={slug} title={title} width={doc.previewWidth ?? 1440} examples={doc.examples} />
        ) : null}

        {contract.layout?.length ? (
          <section className={styles.section} aria-labelledby={`${slug}-layout`}>
            <h2 id={`${slug}-layout`} className={styles.sectionTitle}>
              Layout
            </h2>
            <List items={contract.layout} />
          </section>
        ) : null}

        <DocPageExtras slug={contract.id} />

        <section className={styles.section} aria-labelledby={`${slug}-built`}>
          <h2 id={`${slug}-built`} className={styles.sectionTitle}>
            Built from
          </h2>
          {contract.contains.length > 0 ? (
            <ul className={styles.chips}>
              {contract.contains.map((id) => {
                const link = builtFromLink(id);
                return (
                  <li key={id}>
                    <Link href={link.href} className={styles.chip}>
                      {link.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className={playground.body}>
              No other kit components: {name} is its own markup, styled only with kit tokens.
            </p>
          )}
        </section>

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
