import type { Metadata } from "next";
import type { ReactNode } from "react";
import { canonical } from "@/lib/site";
import { describe } from "@/lib/seo";

export const metadata: Metadata = {
  ...canonical("/components"),
  title: {
    default: "Components",
    template: "%s · Nistha",
  },
  ...describe(
    "React components, each with a contract an agent can read. Pick one to see it live, copy its prompt, and check its rules.",
  ),
};

export default function ComponentsLayout({ children }: { children: ReactNode }) {
  return children;
}
