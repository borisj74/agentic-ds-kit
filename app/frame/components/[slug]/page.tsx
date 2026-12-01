import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PAPER_SPECIMENS, specimenFor } from "@/lib/paper-boards";
import { SpecimenFrame } from "../../../_components/paper/SpecimenFrame";

/** A component's Paper boards on their own (no docs chrome), for drawing them into Paper. `?mode=dark` shows the Dark boards. */
export function generateStaticParams() {
  return PAPER_SPECIMENS.map((spec) => ({ slug: spec.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const label = specimenFor(slug)?.label;
  return { title: label ? `${label} boards` : "Boards", robots: { index: false } };
}

export default async function ComponentBoardsPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ mode?: string | string[] }>;
}) {
  const { slug } = await params;
  if (!specimenFor(slug)) notFound();
  const query = await searchParams;
  const mode = (Array.isArray(query.mode) ? query.mode[0] : query.mode) === "dark" ? "dark" : "light";
  return <SpecimenFrame id={slug} mode={mode} />;
}
