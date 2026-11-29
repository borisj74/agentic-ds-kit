import type { Metadata } from "next";
import { Suspense } from "react";
import { canonical } from "@/lib/site";
import { SHOWCASE_PATH } from "@/lib/showcase/billing-fix";
import { ShowcaseView } from "../_components/ShowcaseView";

export const metadata: Metadata = {
  title: "Ship the billing fix",
  description: "A full agent workflow, built only from Nistha components: plan, run, approve, review, pull request and release.",
  ...canonical(SHOWCASE_PATH),
};

export default function ShipTheBillingFixPage() {
  return (
    <Suspense>
      <ShowcaseView />
    </Suspense>
  );
}
