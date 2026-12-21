import type { Metadata } from "next";
import { ThemePlayground } from "./ThemePlayground";
import { canonical } from "@/lib/site";
import { describe } from "@/lib/seo";

export const metadata: Metadata = {
  ...canonical("/theme"),
  title: "Theme builder",
  ...describe(
    "Use the Nistha theme builder to change brand colors, fonts, radius and shadows, then copy the theme CSS or a prompt for your agent.",
  ),
};

export default function ThemePage() {
  return <ThemePlayground />;
}
