"use client";

import type { ReactNode } from "react";
import { AppHeader, Badge, Button, Card, Field, IconButton, Input, PageHeader, Select, SideNav, Tabs } from "agentic-ds-kit";

type Props = Record<string, unknown>;

/* Real copy, same everywhere, so boards differ only by the prop under test. */
const OPTIONS = [
  { value: "monthly", label: "Monthly" },
  { value: "annual", label: "Annual" },
];
const TAB_ITEMS = [
  { id: "overview", label: "Overview" },
  { id: "runs", label: "Runs", count: 3 },
  { id: "settings", label: "Settings" },
];
const NAV_ITEMS = [
  { id: "home", label: "Home", icon: "House", active: true },
  { id: "agents", label: "Agents", icon: "Bot", badge: "3" },
  { id: "runs", label: "Runs", icon: "Activity" },
  { id: "settings", label: "Settings", icon: "Settings" },
];

/**
 * One render per specimen id. Each gets the board's axis, state and size props spread in, so the
 * component is the kit's own, with its own defaults for everything else.
 */
export const SPECIMEN_RENDER: Record<string, (props: Props, key: string) => ReactNode> = {
  button: (props) => <Button {...props}>Save changes</Button>,
  iconbutton: (props) => <IconButton icon="Download" ariaLabel="Download" {...props} />,
  input: (props, key) => <Input id={`input-${key}`} placeholder="name@company.com" aria-label="Email" {...props} />,
  field: (props, key) => (
    <Field label="VAT number" htmlFor={`field-${key}`} hint="Starts with a country code." {...props}>
      <Input id={`field-${key}`} defaultValue="DE12345678" />
    </Field>
  ),
  select: (props, key) => <Select id={`select-${key}`} placeholder="Billing period" aria-label="Billing period" options={OPTIONS} {...props} />,
  badge: (props) => <Badge {...props}>Active</Badge>,
  card: (props) => (
    <Card title="Payment method" description="Charged on the 1st of each month." {...props}>
      <p>Visa ending 4242</p>
    </Card>
  ),
  tabs: (props) => <Tabs defaultValue="overview" items={TAB_ITEMS} {...props} />,
  pageheader: (props) => (
    <PageHeader
      title="Invoices"
      subtitle="Bills sent to customers this quarter."
      breadcrumbs={[{ label: "Billing", href: "#" }, { label: "Invoices" }]}
      actions={<Button iconStart="Plus">New invoice</Button>}
      {...props}
    />
  ),
  appheader: (props) => <AppHeader title="Acme" mark="A" searchPlaceholder="Search" {...props} />,
  sidenav: (props) => <SideNav title="Agentix" mark="A" items={NAV_ITEMS} {...props} />,
};
