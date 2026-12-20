import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ALL_SCREEN_DOCS, screenDoc } from "@/lib/screens";
import { ScreenView } from "../ScreenView";
import { canonical } from "@/lib/site";
import { contractDescription, describe } from "@/lib/seo";

export function generateStaticParams() {
  return ALL_SCREEN_DOCS.map((doc) => ({ slug: doc.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const doc = screenDoc(slug);
  return {
    title: doc?.label ?? "Screen",
    ...canonical(`/screens/${slug}`),
    ...describe(contractDescription(doc?.contract.id)),
  };
}

export default async function ScreenPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!screenDoc(slug)) notFound();
  return <ScreenView slug={slug} />;
}
