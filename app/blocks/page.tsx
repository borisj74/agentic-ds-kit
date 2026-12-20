import type { Metadata } from "next";
import playground from "../playground.module.css";
import { BlocksIndex } from "./BlocksIndex";
import { canonical } from "@/lib/site";
import { describe } from "@/lib/seo";
import { DocPage } from "../_components/DocPage";

export const metadata: Metadata = {
  title: "Blocks",
  ...canonical("/blocks"),
  ...describe(
    "A block is a kit component for a whole area of a screen, built from other kit components. Import it like any component and give it your data.",
  ),
};

export default function BlocksIndexPage() {
  return (
    <DocPage>
      <BlocksIndex />
    </DocPage>
  );
}
