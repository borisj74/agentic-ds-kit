import type { Metadata } from "next";
import playground from "../playground.module.css";
import { ScreensIndex } from "./ScreensIndex";
import { canonical } from "@/lib/site";

export const metadata: Metadata = { title: "Screens", ...canonical("/screens") };

export default function ScreensIndexPage() {
  return (
    <div className={playground.docPage}>
      <div className={playground.docShell}>
        <ScreensIndex />
      </div>
    </div>
  );
}
