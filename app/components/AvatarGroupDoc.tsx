"use client";

import { useState } from "react";
import { AvatarGroup } from "agentic-ds-kit";
import { CodeBlock } from "./CodeBlock";
import { FACES } from "./faces";
import styles from "./ComponentDoc.module.css";
import { DocTabList } from "./DocTabList";
import { DocNotes } from "./DocNotes";

const MIXED = [
  { name: "Maya Chen", src: FACES["Maya Chen"] },
  { name: "Ada Jones" },
  { name: "Noah Williams", src: FACES["Noah Williams"] },
  { name: "Leo" },
  { name: "Iris Okafor", src: FACES["Iris Okafor"] },
  { name: "Rio Vale" },
] as const;

const INITIALS = [
  { name: "Boris Jovanovic" },
  { name: "Ada Jones" },
  { name: "Mira" },
  { name: "Leo" },
] as const;

const PHOTOS = [
  { name: "Maya Chen", src: FACES["Maya Chen"] },
  { name: "Noah Williams", src: FACES["Noah Williams"] },
  { name: "Iris Okafor", src: FACES["Iris Okafor"] },
] as const;

export function AvatarGroupDoc() {
  const [tab, setTab] = useState<"preview" | "variants">("preview");

  return (
    <div>
      <header className={styles.hero}>
        <h2 className={styles.heroTitle}>AvatarGroup</h2>
        <p className={styles.lede}>Overlapping kit Avatars. Leftover is +N, not another person.</p>
      </header>

      <section className={styles.master} aria-labelledby="avatargroup-master">
        <div className={styles.masterHeader}>
          <h2 id="avatargroup-master" className={styles.masterTitle}>
            Master
          </h2>
          <p className={styles.masterSummary}>Six people at medium size: three faces plus +3. Set size from xs to xl, as on Avatar.</p>
          <DocTabList value={tab} onChange={(id) => setTab(id as "preview" | "variants")} />
        </div>

        {tab === "preview" ? (
          <div role="tabpanel" aria-label="Preview">
            <div className={styles.layout}>
              <div className={styles.canvas}>
                <div className={styles.previewRow}>
                  <AvatarGroup size="md" max={3} ariaLabel="Assignees" items={[...MIXED]} />
                </div>
              </div>
            </div>
            <DocNotes>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Only kit Avatars. One person is Avatar. Badge is not for people. Extra people collapse to +N,
                  not another face; screen readers hear it as 3 more. Each face has a card-coloured ring. Sizes
                  match Avatar, xs 20 to xl 48.
                </p>
              </div>
              <CodeBlock
                code={[
                  `<AvatarGroup size="md" max={3} ariaLabel="Assignees" items={[`,
                  `  { name: "Maya Chen", src: "/faces/maya-chen.jpg" },`,
                  `  { name: "Ada Jones" },`,
                  `  { name: "Noah Williams", src: "/faces/noah-williams.jpg" },`,
                  `  { name: "Leo" },`,
                  `  { name: "Iris Okafor", src: "/faces/iris-okafor.jpg" },`,
                  `  { name: "Rio Vale" },`,
                  `]} />`,
                ].join("\n")}
              />
            </DocNotes>
          </div>
        ) : (
          <div className={styles.variants} role="tabpanel" aria-label="Variants">
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Tight stack</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewRow}>
                  <AvatarGroup size="md" max={4} ariaLabel="Assignees" items={[...INITIALS]} />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Four initials, max 4. When the row fits, there is no leftover count.
                </p>
              </div>
              <CodeBlock
                code={[
                  `<AvatarGroup size="md" max={4} ariaLabel="Assignees" items={[`,
                  `  { name: "Boris Jovanovic" },`,
                  `  { name: "Ada Jones" },`,
                  `  { name: "Mira" },`,
                  `  { name: "Leo" },`,
                  `]} />`,
                ].join("\n")}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Overflow +N</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewRow}>
                  <AvatarGroup size="md" max={3} ariaLabel="Assignees" items={[...MIXED]} />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Six people, max 3. The leftover is a count circle (+3), not an Avatar — Avatar requires a
                  person name.
                </p>
              </div>
              <CodeBlock
                code={[
                  `<AvatarGroup size="md" max={3} ariaLabel="Assignees" items={[`,
                  `  { name: "Maya Chen", src: "/faces/maya-chen.jpg" },`,
                  `  { name: "Ada Jones" },`,
                  `  { name: "Noah Williams", src: "/faces/noah-williams.jpg" },`,
                  `  { name: "Leo" },`,
                  `  { name: "Iris Okafor", src: "/faces/iris-okafor.jpg" },`,
                  `  { name: "Rio Vale" },`,
                  `]} />`,
                ].join("\n")}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>All photos</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewRow}>
                  <AvatarGroup size="md" max={3} ariaLabel="Assignees" items={[...PHOTOS]} />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Every face can be a photo. The page-colored ring keeps the stack readable.
                </p>
              </div>
              <CodeBlock
                code={[
                  `<AvatarGroup size="md" max={3} ariaLabel="Assignees" items={[`,
                  `  { name: "Maya Chen", src: "/faces/maya-chen.jpg" },`,
                  `  { name: "Noah Williams", src: "/faces/noah-williams.jpg" },`,
                  `  { name: "Iris Okafor", src: "/faces/iris-okafor.jpg" },`,
                  `]} />`,
                ].join("\n")}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Sizes</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewStack}>
                  <AvatarGroup size="xs" max={3} ariaLabel="Assignees, extra small" items={[...PHOTOS]} />
                  <AvatarGroup size="sm" max={3} ariaLabel="Assignees, small" items={[...PHOTOS]} />
                  <AvatarGroup size="lg" max={3} ariaLabel="Assignees, large" items={[...PHOTOS]} />
                  <AvatarGroup size="xl" max={3} ariaLabel="Assignees, extra large" items={[...PHOTOS]} />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Use xs or sm in table rows and dense lists, lg or xl on headers and profile cards. Match the size
                  of any single Avatars nearby.
                </p>
              </div>
              <CodeBlock
                code={[
                  `const people = [`,
                  `  { name: "Maya Chen", src: "/faces/maya-chen.jpg" },`,
                  `  { name: "Noah Williams", src: "/faces/noah-williams.jpg" },`,
                  `  { name: "Iris Okafor", src: "/faces/iris-okafor.jpg" },`,
                  `];`,
                  ``,
                  `<AvatarGroup size="xs" max={3} ariaLabel="Assignees, extra small" items={people} />`,
                  `<AvatarGroup size="sm" max={3} ariaLabel="Assignees, small" items={people} />`,
                  `<AvatarGroup size="lg" max={3} ariaLabel="Assignees, large" items={people} />`,
                  `<AvatarGroup size="xl" max={3} ariaLabel="Assignees, extra large" items={people} />`,
                ].join("\n")}
              />
            </section>
          </div>
        )}
      </section>
    </div>
  );
}
