"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Badge, Breadcrumb, Card, Empty, Input, Tabs } from "agentic-ds-kit";
import { filterGalleryItems, galleryGroups, type GalleryFilter, type GalleryItem } from "@/lib/component-gallery";
import { PreviewScope } from "../_components/ThemeScope";
import { FitPreview } from "./FitPreview";
import { GalleryPreview } from "./GalleryPreview";
import styles from "./ComponentGallery.module.css";
import { DocPage } from "../_components/DocPage";

const GROUPS = galleryGroups();
const TOTAL = GROUPS[0].count;

function GalleryGrid({ items }: { items: GalleryItem[] }) {
  return (
    <ul className={styles.grid}>
      {items.map((item) => (
        <li key={item.id} className={styles.cardLink}>
          <Card title={item.label} description={item.description} size="sm">
            {/* Live preview, decorative here: inert keeps its controls out of the tab order. */}
            <div className={styles.preview} inert>
              <Badge className={styles.groupTag} appearance="outline" size="sm">
                {item.group}
              </Badge>
              <PreviewScope className={styles.previewScope}>
                <FitPreview>
                  <GalleryPreview id={item.id} />
                </FitPreview>
              </PreviewScope>
            </div>
          </Card>
          <Link href={item.href} className={styles.cardHit} aria-label={`${item.label}, ${item.group}`} />
        </li>
      ))}
    </ul>
  );
}

function GalleryPanel({ items, query }: { items: GalleryItem[]; query: string }) {
  if (items.length === 0) {
    const searching = query.trim().length > 0;
    return (
      <Empty
        outlined
        icon="Search"
        title="No components found"
        description={searching ? "Nothing matches that search in this group. Try All or another name." : "This group has no components yet."}
      />
    );
  }
  return <GalleryGrid items={items} />;
}

function readGroupParam(): GalleryFilter {
  if (typeof window === "undefined") return "all";
  const group = new URLSearchParams(window.location.search).get("group");
  return GROUPS.some((item) => item.id === group) ? (group as string) : "all";
}

/** Writes ?group= (left out when "all") without adding a history entry. */
function writeParams(group: GalleryFilter) {
  const params = new URLSearchParams();
  if (group !== "all") params.set("group", group);
  const search = params.toString();
  window.history.replaceState(null, "", search ? `${window.location.pathname}?${search}` : window.location.pathname);
}

export function ComponentGallery() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<GalleryFilter>("all");
  const trimmed = query.trim();
  const items = filterGalleryItems(filter, trimmed);

  // ?group=Forms (from the side nav or a breadcrumb) opens that tab.
  useEffect(() => {
    const sync = () => setFilter(readGroupParam());
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  function choose(id: string) {
    setFilter(id);
    writeParams(id);
  }

  return (
    <DocPage className={styles.page}>
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Components" }]} />
      <header className={styles.header}>
        <h1 className={styles.title}>Components</h1>
        <p className={styles.lede}>
          {TOTAL} parts, each with a contract an agent can read. Pick one to see it live, copy its prompt, and check its
          rules.
        </p>
      </header>
      <div className={styles.search} role="search">
        <Input
          id="gallery-search"
          type="search"
          size="sm"
          placeholder="Filter by name or purpose"
          iconStart="Search"
          ariaLabel="Filter components"
          value={query}
          onChange={setQuery}
        />
      </div>
      <Tabs
        variant="segmented"
        size="sm"
        value={filter}
        onChange={choose}
        ariaLabel="Component groups"
        items={GROUPS.map((group) => {
          const count = trimmed ? filterGalleryItems(group.id, trimmed).length : group.count;
          return {
            id: group.id,
            label: `${group.label} ${count}`,
            content: group.id === filter ? <GalleryPanel items={items} query={query} /> : null,
          };
        })}
      />
    </DocPage>
  );
}
