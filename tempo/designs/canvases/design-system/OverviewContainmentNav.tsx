import { Card } from "../../../../packages/kit/ui/Card";
import { Tabs } from "../../../../packages/kit/ui/Tabs";
import { Accordion } from "../../../../packages/kit/ui/Accordion";
import { Breadcrumb } from "../../../../packages/kit/ui/Breadcrumb";
import { Pagination } from "../../../../packages/kit/ui/Pagination";
import { Badge } from "../../../../packages/kit/ui/Badge";
import { Gallery, Row } from "./Chrome";

const two = { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--space-5)" } as const;

export default function OverviewContainmentNav() {
  return (
    <Gallery
      family="containment & navigation"
      title="Containment & navigation"
      description="Grouping content and moving within a page. Card frames one object, Tabs and Accordion split content, Breadcrumb and Pagination say where you are."
    >
      <Row name="Card" note="sm · md, actions, badge">
        <div style={two}>
          <Card
            title="Nightly reconciliation"
            description="Matches payouts to invoices."
            badge={<Badge tone="success">Healthy</Badge>}
            actions={[{ label: "Open", appearance: "outline", mode: "neutral" }]}
          >
            <span style={{ fontSize: 14, color: "var(--text-fg-muted)" }}>Last run 2 hours ago · 412 records</span>
          </Card>
          <Card title="Budget" eyebrow="This month" size="sm" meta="Resets Jan 1">
            <span style={{ fontSize: 24, fontWeight: 600 }}>$1,240</span>
          </Card>
        </div>
      </Row>
      <Row name="Tabs" note="line · segmented">
        <Tabs
          ariaLabel="Run views"
          defaultValue="overview"
          items={[
            { id: "overview", label: "Overview" },
            { id: "steps", label: "Steps", count: 12 },
            { id: "logs", label: "Logs" },
          ]}
        />
        <Tabs
          ariaLabel="Period"
          variant="segmented"
          size="sm"
          defaultValue="week"
          items={[
            { id: "day", label: "Day" },
            { id: "week", label: "Week" },
            { id: "month", label: "Month" },
          ]}
        />
      </Row>
      <Row name="Accordion" note="single · multiple">
        <Accordion
          defaultOpen="what"
          items={[
            { id: "what", title: "What does the agent change?", content: "Only draft invoices. Sent invoices are read-only." },
            { id: "undo", title: "Can I undo a run?", content: "Yes, from the run detail within 24 hours.", meta: "24h" },
          ]}
        />
      </Row>
      <Row name="Breadcrumb · Pagination" note="where you are">
        <Breadcrumb
          items={[
            { label: "Workspace", href: "#" },
            { label: "Agents", href: "#" },
            { label: "Invoice chaser" },
          ]}
        />
        <Pagination defaultPage={3} pageCount={12} />
      </Row>
    </Gallery>
  );
}
