import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isBlockSlug } from "@/lib/playground-nav";
import { blockDoc } from "@/lib/blocks";
import { BlockFrame } from "../../../_components/BlockFrame";

/** A block on its own (no docs chrome): the block page's iframe preview and "Open full screen". */
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const label = blockDoc(slug)?.label;
  return { title: label ? `${label} preview` : "Preview", robots: { index: false } };
}

export default async function BlockFramePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ mode?: string | string[]; example?: string | string[] }>;
}) {
  const { slug } = await params;
  if (!isBlockSlug(slug)) notFound();
  const query = await searchParams;
  const mode = Array.isArray(query.mode) ? query.mode[0] : query.mode;
  const example = Array.isArray(query.example) ? query.example[0] : query.example;
  const label = blockDoc(slug)?.label ?? slug;
  return <BlockFrame slug={slug} label={label} mode={mode} example={example} />;
}
