import type { Metadata } from "next";
import { PageHeader } from "agentic-ds-kit";
import playground from "../playground.module.css";
import { StudioShowcase } from "./StudioShowcase";
import { canonical } from "@/lib/site";
import { DocPage } from "../_components/DocPage";

export const metadata: Metadata = {
  ...canonical("/studio"),
  title: "Studio",
};

export default function StudioPage() {
  return (
    <DocPage>
      <PageHeader
        title="Studio"
        subtitle="Live type, color, radius, shadow, and theme. The Theme panel and the Theme page share one preview."
      />
      <StudioShowcase />
    </DocPage>
  );
}
