import Link from "next/link";
import { Card } from "agentic-ds-kit";
import type { RelatedLink } from "@/lib/related";
import styles from "./Related.module.css";

/**
 * The Related cards at the bottom of a component, block, screen or pattern page: up to four kit
 * Cards with the type, the name, one line and an arrow, each one a link. Pages get the list from
 * `relatedFor` and leave the section out when it is empty.
 */
export function RelatedCards({ links }: { links: RelatedLink[] }) {
  return (
    <ul className={`layout-split layout-split--quarters ${styles.list}`}>
      {links.map((link) => (
        <li key={link.key} className={styles.item}>
          <Card size="sm" headingLevel={3} eyebrow={link.typeLabel} meta="→" title={link.name} description={link.description}>
            {null}
          </Card>
          <Link href={link.href} className={styles.hit} aria-label={`${link.name}, ${link.typeLabel.toLowerCase()}`} />
        </li>
      ))}
    </ul>
  );
}
