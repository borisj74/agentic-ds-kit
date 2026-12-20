import type { Metadata } from "next";
import { FoundationsView } from "./FoundationsView";
import playground from "../playground.module.css";
import { canonical } from "@/lib/site";
import { describe } from "@/lib/seo";
import { DocPage } from "../_components/DocPage";

export const metadata: Metadata = {
  ...canonical("/foundations"),
  title: "Foundations",
  ...describe(
    "Color, type, space, icons, layout, radius, border, shadow, motion, and opacity. Components bind to semantic vars only.",
  ),
};

export default function FoundationsPage() {
  return (
    <DocPage>
      <h1 className={playground.pageTitle}>Foundations</h1>
      <p className={playground.pageLead}>
        Color, type, space, icons, layout, radius, border, shadow, motion, and opacity. Components
        bind to semantic vars only.
      </p>
      <FoundationsView />
    </DocPage>
  );
}
