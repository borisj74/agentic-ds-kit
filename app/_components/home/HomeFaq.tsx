"use client";

import { Accordion, Button } from "agentic-ds-kit";
import { HOME_FAQ } from "@/lib/home.sample";
import { SITE_URL } from "@/lib/site";
import styles from "./Home.module.css";

const QUESTION = `Explain the Nistha agentic design system (agentic-ds-kit, ${SITE_URL}): what it is, how a coding agent uses it and how to install it.`;

/** Ask an assistant about the kit: each opens a new chat with the question filled in. */
const ASK = [
  { id: "claude", label: "Claude", href: `https://claude.ai/new?q=${encodeURIComponent(QUESTION)}` },
  { id: "chatgpt", label: "ChatGPT", href: `https://chatgpt.com/?q=${encodeURIComponent(QUESTION)}` },
  { id: "perplexity", label: "Perplexity", href: `https://www.perplexity.ai/search?q=${encodeURIComponent(QUESTION)}` },
];

/** Questions: the head with a way to ask an AI instead, then the answers in a kit Accordion, the first one open. */
export function HomeFaq() {
  return (
    <section className={`${styles.section} ${styles.sectionTight}`} aria-labelledby="faq-title">
      <div className={`${styles.head} ${styles.faq}`}>
        <h2 id="faq-title" className={`${styles.title} ${styles.titleH3}`}>
          Questions
        </h2>
        <p className={styles.sub}>Still unsure? Ask an AI. It reads the same docs your agent does.</p>
        <div className={styles.faqAsk}>
          {ASK.map((item) => (
            <Button
              key={item.id}
              size="sm"
              appearance="outline"
              mode="neutral"
              iconEnd="ArrowUpRight"
              onClick={() => window.open(item.href, "_blank", "noopener")}
            >
              {item.label}
            </Button>
          ))}
        </div>
      </div>
      <div className={styles.faq}>
        <Accordion items={HOME_FAQ} defaultOpen={HOME_FAQ[0].id} />
      </div>
    </section>
  );
}
