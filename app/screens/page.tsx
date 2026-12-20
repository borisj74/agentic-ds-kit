import type { Metadata } from "next";
import playground from "../playground.module.css";
import { ScreensIndex } from "./ScreensIndex";
import { canonical } from "@/lib/site";
import { describe } from "@/lib/seo";
import { DocPage } from "../_components/DocPage";

export const metadata: Metadata = {
  title: "Screens",
  ...canonical("/screens"),
  ...describe(
    "A screen is a whole page exported from the kit. Import it once, pass your data and callbacks; its nav, loading and empty states come with it.",
  ),
};

export default function ScreensIndexPage() {
  return (
    <DocPage>
      <ScreensIndex />
    </DocPage>
  );
}
