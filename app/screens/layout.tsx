import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: {
    default: "Screens",
    template: "%s · Nistha",
  },
};

export default function ScreensLayout({ children }: { children: ReactNode }) {
  return children;
}
