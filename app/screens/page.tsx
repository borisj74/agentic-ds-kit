import type { Metadata } from "next";
import playground from "../playground.module.css";
import { ScreensIndex } from "./ScreensIndex";
import { canonical } from "@/lib/site";
import { DocPage } from "../_components/DocPage";

export const metadata: Metadata = { title: "Screens", ...canonical("/screens") };

export default function ScreensIndexPage() {
  return (
    <DocPage>
      <ScreensIndex />
    </DocPage>
  );
}
