"use client";

import { Circle, CircleCheck, CircleX } from "lucide-react";
import { Badge, Button, Card, Field, Input, PermissionRequest, Scorecard } from "agentic-ds-kit";
import styles from "./HomeInstall.module.css";

/** Run detail's steps in its failed state: one done, one failed, two not reached. */
const RUN_STEPS = [
  { id: "fetch", label: "Fetch Stripe charges", time: "1.2s", state: "done" },
  { id: "match", label: "Match payments", time: "0.6s", state: "failed" },
  { id: "ledger", label: "Update ledger", state: "next" },
  { id: "paid", label: "Mark INV-1842 paid", state: "next" },
] as const;

const STEP_ICON = { done: CircleCheck, failed: CircleX, next: Circle };

function RunDetailLive() {
  return (
    <Card
      size="sm"
      title="Reconcile INV-1842"
      description="Halvorsen Freight, $4,180.00 due 15 Nov"
      badge={
        <Badge size="sm" tone="danger">
          Failed
        </Badge>
      }
      badgeInline
    >
      <div className={styles.liveBody}>
        <ul className={styles.liveSteps}>
          {RUN_STEPS.map((step) => {
            const Icon = STEP_ICON[step.state];
            return (
              <li key={step.id} className={styles.liveStep} data-state={step.state}>
                <Icon size={16} aria-hidden />
                <span>{step.label}</span>
                {"time" in step ? <span className={styles.liveTime}>{step.time}</span> : null}
              </li>
            );
          })}
        </ul>
        <p className={styles.liveError}>Short by $72.00: charges $4,108.00, invoice $4,180.00</p>
        <div className={styles.liveActions}>
          <Button size="sm" appearance="outline" mode="neutral">
            Ask agent
          </Button>
          <Button size="sm" appearance="solid" mode="neutral">
            Retry step
          </Button>
        </div>
      </div>
    </Card>
  );
}

function PermissionsLive() {
  return (
    <PermissionRequest
      title="Billing agent wants to issue refunds"
      description="Up to $200 each, for invoices paid twice."
      status="pending"
      scopes={[{ id: "refunds", resource: "Stripe refunds", access: "write", limit: "Up to $200" }]}
      requestedAt="requested 14:02"
      onGrant={() => {}}
      onDeny={() => {}}
    />
  );
}

function DashboardLive() {
  return (
    <div className={styles.liveStack}>
      <Scorecard size="sm" label="MRR" value="$48,210" delta="+4.1%" trend="up" hint="vs last month" />
      <Scorecard size="sm" label="Overdue · 14 invoices" value="$12,940" delta="+2" trend="up" goodWhen="down" hint="vs last week" />
    </div>
  );
}

function SignInLive() {
  return (
    <Card size="sm" title="Sign in to Northwind">
      <div className={styles.liveBody}>
        <Field label="Email" htmlFor="install-live-email">
          <Input id="install-live-email" type="email" defaultValue="ana@northwind.example" />
        </Field>
        <Field label="Password" htmlFor="install-live-password">
          <Input id="install-live-password" type="password" placeholder="8 or more characters" />
        </Field>
        <Button appearance="solid" mode="neutral">
          Sign in
        </Button>
      </div>
    </Card>
  );
}

const LIVE: Record<string, () => React.JSX.Element> = {
  "run-detail": RunDetailLive,
  "agent-permissions": PermissionsLive,
  dashboard: DashboardLive,
  "sign-in": SignInLive,
};

/** The heart of one pattern in its shown state, in kit parts, small enough to read beside the code. */
export function InstallLive({ id }: { id: string }) {
  const Live = LIVE[id];
  return Live ? (
    <div className={styles.liveCard} inert>
      <Live />
    </div>
  ) : null;
}
