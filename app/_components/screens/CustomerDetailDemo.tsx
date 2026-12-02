"use client";

import { useState } from "react";
import { CustomerDetailScreen, type CustomerDetailTab } from "agentic-ds-kit";
import type { ScreenState } from "@/lib/screens";
import { DEMO_USER } from "./demoUser";
import {
  SAMPLE_CUSTOMER,
  SAMPLE_CUSTOMER_PAST_DUE,
  SAMPLE_INVOICES,
  SAMPLE_INVOICES_PAST_DUE,
} from "../../../packages/kit/ui/CustomerDetailScreen/customerDetail.sample";

const TAB: Partial<Record<ScreenState, CustomerDetailTab>> = {
  "invoices-tab": "invoices",
  "activity-tab": "activity",
};

/** The live Customer detail screen with its sample customer, in one of its page states. Empty is Not found. */
export function CustomerDetailDemo({ state }: { state: ScreenState }) {
  const [tab, setTab] = useState<CustomerDetailTab>(TAB[state] ?? "overview");
  const pastDue = state === "past-due";
  return (
    <CustomerDetailScreen
      user={DEMO_USER}
      key={state}
      customer={state === "empty" ? null : pastDue ? SAMPLE_CUSTOMER_PAST_DUE : SAMPLE_CUSTOMER}
      invoices={pastDue ? SAMPLE_INVOICES_PAST_DUE : SAMPLE_INVOICES}
      tab={tab}
      onTabChange={setTab}
      loading={state === "loading"}
      onAction={() => undefined}
      onNavigate={() => undefined}
    />
  );
}
