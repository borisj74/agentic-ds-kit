"use client";

import { BillingOpsCommandCenterScreen } from "agentic-ds-kit";
import type { ScreenState } from "@/lib/screens";
import { DEMO_USER } from "./demoUser";
import {
  SAMPLE_BILLING_OPS_APPROVALS_CLEARED,
  SAMPLE_BILLING_OPS_INCIDENT,
} from "../../../packages/kit/ui/BillingOpsCommandCenterScreen/billingOps.sample";

/** The live Billing ops command center with its sample data, in one of its page states. Empty is the all-clear day. */
export function BillingOpsCommandCenterDemo({ state }: { state: ScreenState }) {
  const allClear = state === "empty";
  return (
    <BillingOpsCommandCenterScreen
      user={DEMO_USER}
      key={state}
      attention={allClear ? [] : undefined}
      approvals={allClear ? [] : state === "approvals-cleared" ? SAMPLE_BILLING_OPS_APPROVALS_CLEARED : undefined}
      incident={state === "incident" ? SAMPLE_BILLING_OPS_INCIDENT : null}
      loading={state === "loading"}
      error={state === "error" ? { title: "We couldn't load billing data", reference: "REQ-7F3A-2291" } : null}
      onRetry={() => undefined}
      onAction={() => undefined}
      onNavigate={() => undefined}
    />
  );
}
