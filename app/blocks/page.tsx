import type { Metadata } from "next";
import playground from "../playground.module.css";
import { BlocksIndex } from "./BlocksIndex";
import { canonical } from "@/lib/site";
import { DocPage } from "../_components/DocPage";

export const metadata: Metadata = { title: "Blocks", ...canonical("/blocks") };

export default function BlocksIndexPage() {
  return (
    <DocPage>
      <BlocksIndex />
    </DocPage>
  );
}
