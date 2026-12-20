import type { Metadata } from "next";
import type { ReactNode } from "react";
import { canonical } from "@/lib/site";
import { describe } from "@/lib/seo";

export const metadata: Metadata = {
  ...canonical("/patterns"),
  title: {
    default: "Patterns",
    template: "%s · Nistha",
  },
  ...describe("Screens built from kit components that you copy in with their add command, borrow from, or ignore."),
};

export default function PatternsLayout({ children }: { children: ReactNode }) {
  return children;
}
