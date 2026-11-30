import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { screenDoc, type ScreenState } from "@/lib/screens";
import { ScreenFrame } from "../../../_components/ScreenFrame";

const STATES: ScreenState[] = ["default", "loading", "empty", "live", "blocked", "edited", "high-risk", "changes-requested", "drawer-open", "needs-attention", "filtered-empty", "create-agent", "new-agent-setup", "past-due", "invoices-tab", "activity-tab", "detail-open", "agents-only", "test-run", "thinking", "awaiting-approval", "approved", "error", "incident", "approvals-cleared", "mitigated", "resolved", "running", "regression", "promoted"];

/** A screen on its own (no docs chrome): the screen page's iframe preview and "Open full screen". */
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const label = screenDoc(slug)?.label;
  return { title: label ? `${label} preview` : "Preview", robots: { index: false } };
}

const first = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value);

export default async function ScreenFramePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ mode?: string | string[]; state?: string | string[] }>;
}) {
  const { slug } = await params;
  if (!screenDoc(slug)) notFound();
  const query = await searchParams;
  const asked = first(query.state);
  const state = STATES.find((item) => item === asked) ?? "default";
  return <ScreenFrame slug={slug} mode={first(query.mode)} state={state} />;
}
