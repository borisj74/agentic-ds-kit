import type { Metadata } from "next";
import contracts from "agentic-ds-kit/contracts/index.json";
import { alt, contentType, size } from "@/app/opengraph-image";

/** The site name shown in social previews (og:site_name). */
export const SITE_NAME = "Nistha";

/** About as long as search results show a description before they cut it. */
const MAX_LENGTH = 160;

const intents = new Map<string, string>(contracts.map((entry) => [entry.id, entry.intent]));

/**
 * A meta description from a contract intent: its first sentence, without a leading
 * "Block:", "Screen:", "Pattern:" or "Component:" label, cut at a whole word near 160 characters.
 */
export function describeIntent(intent: string): string {
  const text = intent.replace(/\s+/g, " ").trim().replace(/^(block|screen|pattern|component):\s*/i, "");
  const sentence = text.match(/^.*?[.!?](?=\s+[A-Z(]|$)/)?.[0] ?? text;
  const capitalized = sentence.charAt(0).toUpperCase() + sentence.slice(1);
  if (capitalized.length <= MAX_LENGTH) return capitalized;
  const cut = capitalized.slice(0, MAX_LENGTH - 1);
  const atWord = cut.slice(0, cut.lastIndexOf(" ")).replace(/[\s,;:(—–-]+$/, "");
  return `${atWord}…`;
}

/** The meta description for a contract id, or undefined when the id has no contract. */
export function contractDescription(id: string | undefined): string | undefined {
  const intent = id ? intents.get(id) : undefined;
  return intent ? describeIntent(intent) : undefined;
}

/** The share card from app/opengraph-image.tsx and app/twitter-image.tsx, at their served paths. */
const shareImage = (url: string) => ({ url, alt, type: contentType, ...size });

/**
 * The description plus matching og:description and twitter:description. Next replaces a parent's
 * openGraph and twitter objects whole and then drops the root share-card files, so the site name,
 * type, card and images come along here too.
 */
export function describe(description: string | undefined): Metadata {
  if (!description) return {};
  return {
    description,
    openGraph: { type: "website", siteName: SITE_NAME, description, images: [shareImage("/opengraph-image")] },
    twitter: { card: "summary_large_image", description, images: [shareImage("/twitter-image")] },
  };
}
