import { Checkbox } from "../../../../packages/kit/ui/Checkbox";
import { RadioGroup } from "../../../../packages/kit/ui/RadioGroup";
import { Switch } from "../../../../packages/kit/ui/Switch";
import { Slider } from "../../../../packages/kit/ui/Slider";
import { SegmentedControl } from "../../../../packages/kit/ui/SegmentedControl";
import { Demo, Gallery, Row } from "./Chrome";

export default function OverviewSelectionControls() {
  return (
    <Gallery
      family="selection controls"
      title="Selection controls"
      description="Binary and single-choice inputs. Checkbox for form choices submitted later, Switch for settings that apply at once, RadioGroup for one of a few visible options, SegmentedControl for view modes, Slider for a value in a range."
    >
      <Row name="Checkbox" note="sm · md · lg, states">
        <Demo label="states">
          <Checkbox id="ov-cb-1" label="Email me a summary" defaultChecked />
          <Checkbox id="ov-cb-2" label="Include archived" />
          <Checkbox id="ov-cb-3" label="Some selected" indeterminate />
        </Demo>
        <Demo label="other">
          <Checkbox id="ov-cb-4" label="Disabled" disabled />
          <Checkbox id="ov-cb-5" label="Accept terms" error />
          <Checkbox id="ov-cb-6" label="Small" size="sm" defaultChecked />
        </Demo>
      </Row>
      <Row name="Switch" note="applies immediately">
        <Demo label="states">
          <Switch id="ov-sw-1" label="Auto-approve low risk" defaultChecked />
          <Switch id="ov-sw-2" label="Notify on failure" />
          <Switch id="ov-sw-3" label="Disabled" disabled />
        </Demo>
      </Row>
      <Row name="RadioGroup" note="list · card layouts">
        <RadioGroup
          name="ov-autonomy"
          legend="Autonomy"
          orientation="horizontal"
          defaultValue="ask"
          options={[
            { value: "ask", label: "Ask first" },
            { value: "auto", label: "Act, then report" },
            { value: "off", label: "Off" },
          ]}
        />
        <RadioGroup
          name="ov-plan"
          legend="Plan"
          layout="card"
          orientation="horizontal"
          defaultValue="team"
          options={[
            { value: "starter", label: "Starter", description: "One workspace" },
            { value: "team", label: "Team", description: "Shared agents", badge: "Popular" },
          ]}
        />
      </Row>
      <Row name="SegmentedControl" note="sm · md, icons">
        <Demo label="text">
          <SegmentedControl
            ariaLabel="Range"
            defaultValue="7d"
            items={[
              { value: "24h", label: "24h" },
              { value: "7d", label: "7 days" },
              { value: "30d", label: "30 days" },
            ]}
          />
        </Demo>
        <Demo label="icons">
          <SegmentedControl
            ariaLabel="View"
            size="sm"
            defaultValue="list"
            items={[
              { value: "list", label: "List", icon: "AlignLeft" },
              { value: "board", label: "Board", icon: "LayoutGrid" },
            ]}
          />
        </Demo>
      </Row>
      <Row name="Slider" note="single value or range">
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-5)", width: 360 }}>
          <Slider value={40} aria-label="Temperature" />
          <Slider value={[20, 70]} aria-label="Price range" />
        </div>
      </Row>
    </Gallery>
  );
}
