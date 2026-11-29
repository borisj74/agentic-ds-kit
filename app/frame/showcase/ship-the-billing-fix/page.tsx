import type { Metadata } from "next";
import { ShowcaseFrame } from "../../../showcase/_components/ShowcaseFrame";

export const metadata: Metadata = { title: "Ship the billing fix preview", robots: { index: false } };

const first = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value);

/** One step of the "Ship the billing fix" showcase on its own (no docs chrome). */
export default async function ShowcaseFramePage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string | string[]; step?: string | string[] }>;
}) {
  const query = await searchParams;
  return <ShowcaseFrame step={first(query.step)} mode={first(query.mode)} />;
}
