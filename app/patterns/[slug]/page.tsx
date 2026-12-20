import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isPatternSlug, PATTERN_ITEMS } from "@/lib/playground-nav";
import { PatternsView } from "../PatternsView";
import { canonical } from "@/lib/site";
import { contractDescription, describe } from "@/lib/seo";

export function generateStaticParams() {
  return PATTERN_ITEMS.map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const label = PATTERN_ITEMS.find((item) => item.slug === slug)?.label;
  if (!label) return { title: "Pattern", ...canonical(`/patterns/${slug}`) };
  return { title: label, ...canonical(`/patterns/${slug}`), ...describe(contractDescription(slug)) };
}

export default async function PatternPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ state?: string | string[]; view?: string | string[] }>;
}) {
  const { slug } = await params;
  if (!isPatternSlug(slug)) notFound();
  const query = await searchParams;
  // ?state=<id>; older links used ?view=<id>.
  const pick = query.state ?? query.view;
  const view = Array.isArray(pick) ? pick[0] : pick;
  return <PatternsView slug={slug} view={view} />;
}
