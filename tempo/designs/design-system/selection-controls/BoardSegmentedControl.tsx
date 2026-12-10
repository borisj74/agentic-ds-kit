import { List, SquareKanban } from "lucide-react";
import { SegmentedControl } from "../../../../packages/kit/ui/SegmentedControl";
import { Code, Demo, PageFrame, PageTitle, Row } from "./Chrome";

const BILLING = [
  { value: "month", label: "Monthly" },
  { value: "year", label: "Yearly" },
];

// Same items as app/components/SegmentedControlDoc.tsx:15. "List" and "SquareKanban" are outside the
// kit's curated icon set (the docs app loads agentic-ds-kit/icons-on-demand), so they pass the Lucide
// component here — the kit's documented alternative. "LayoutGrid" is curated and stays a name.
const WITH_ICONS = [
  { value: "list", label: "List", icon: List },
  { value: "grid", label: "Grid", icon: "LayoutGrid" },
  { value: "board", label: "Board", icon: SquareKanban, disabled: true },
];

const APPEARANCE = [
  { value: "light", label: "Light", icon: "Sun" },
  { value: "dark", label: "Dark", icon: "Moon" },
];

export function BoardSegmentedControl() {
  return (
    <PageFrame>
      <PageTitle
        title="SegmentedControl"
        description={
          <>
            One of two to five short options in a joined track — billing period, density, view. A{" "}
            <Code>role=&quot;radiogroup&quot;</Code> of <Code>role=&quot;radio&quot;</Code> buttons with roving tabindex, named by the
            required <Code>ariaLabel</Code>. It picks a value; switching panels of content is Tabs.
          </>
        }
      />

      <Row name="Options" description="Text-only, or with a leading icon. A disabled segment stays visible and is skipped by the arrow keys.">
        <Demo label="text">
          <SegmentedControl ariaLabel="Billing" defaultValue="year" items={BILLING} />
        </Demo>
        <Demo label="three">
          <SegmentedControl
            ariaLabel="Spacing density"
            defaultValue="default"
            items={[
              { value: "compact", label: "Compact" },
              { value: "default", label: "Default" },
              { value: "comfy", label: "Comfy" },
            ]}
          />
        </Demo>
        <Demo label="icons">
          <SegmentedControl ariaLabel="Density" defaultValue="list" items={WITH_ICONS} />
          <SegmentedControl ariaLabel="Appearance" defaultValue="light" items={APPEARANCE} />
        </Demo>
      </Row>

      <Row name="Sizes" description="sm and md (default). No lg.">
        <Demo label="sm">
          <SegmentedControl ariaLabel="Density" size="sm" defaultValue="list" items={WITH_ICONS} />
        </Demo>
        <Demo label="md">
          <SegmentedControl ariaLabel="Density" size="md" defaultValue="grid" items={WITH_ICONS} />
        </Demo>
      </Row>

      <Row name="Full width & disabled" description="fullWidth stretches the track and splits it evenly — e.g. a filter above a list pane. disabled locks every segment.">
        <Demo label="fullWidth">
          <div style={{ width: 360 }}>
            <SegmentedControl
              ariaLabel="Queue filter"
              fullWidth
              defaultValue="open"
              items={[
                { value: "open", label: "Open" },
                { value: "mine", label: "Mine" },
                { value: "done", label: "Done" },
              ]}
            />
          </div>
        </Demo>
        <Demo label="disabled">
          <SegmentedControl ariaLabel="Billing" disabled defaultValue="month" items={BILLING} />
        </Demo>
      </Row>

      <Row name="Tooltip" description="item.tooltip wraps that segment in a kit Tooltip, shown on hover and keyboard focus. The label stays the name.">
        <Demo label="tooltip">
          <SegmentedControl
            ariaLabel="Billing"
            defaultValue="month"
            items={[
              { value: "month", label: "Monthly" },
              { value: "year", label: "Yearly", tooltip: "Two months free" },
            ]}
          />
        </Demo>
      </Row>
    </PageFrame>
  );
}
