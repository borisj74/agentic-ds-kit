import { Checkbox } from "../../../../packages/kit/ui/Checkbox";
import { RadioGroup } from "../../../../packages/kit/ui/RadioGroup";
import { Switch } from "../../../../packages/kit/ui/Switch";
import { SegmentedControl } from "../../../../packages/kit/ui/SegmentedControl";
import { ControlledSlider } from "./ControlledSlider";
import { Code, PageFrame, StatCard } from "./Chrome";

const para = {
  margin: 0,
  fontSize: "var(--type-size-body-sm)",
  lineHeight: "var(--type-line-body-sm)",
  color: "var(--text-fg-muted)",
} as const;

/** Which control for which job — straight from each contract's useWhen / doNotUseWhen. */
const PICKER: { need: string; use: string }[] = [
  { need: "An independent yes/no that is saved with a form", use: "Checkbox" },
  { need: "A preference that takes effect the moment it flips", use: "Switch" },
  { need: "Exactly one of 2–6 visible options, with room for a label", use: "RadioGroup" },
  { need: "Exactly one of 2–5 short options in a compact joined track", use: "SegmentedControl" },
  { need: "A number, or a min–max range, along a continuous scale", use: "Slider" },
];

export function BoardIntro() {
  return (
    <PageFrame>
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-6)", maxWidth: 680 }}>
        <div style={{ fontSize: "var(--type-size-caption)", letterSpacing: "var(--type-tracking-wide)", textTransform: "uppercase", color: "var(--text-fg-subtle)" }}>
          Components
        </div>
        <h1
          style={{
            margin: 0,
            fontFamily: "var(--font-heading)",
            fontSize: "var(--type-size-heading-1)",
            lineHeight: "var(--type-line-heading-1)",
            fontWeight: "var(--type-weight-heading)",
            letterSpacing: "var(--type-tracking-heading-1)",
          }}
        >
          Selection Controls
        </h1>
        <p style={para}>
          Five kit pieces let people pick a value without typing: <strong>Checkbox</strong>, <strong>Switch</strong>,{" "}
          <strong>RadioGroup</strong>, <strong>SegmentedControl</strong> and <strong>Slider</strong>. Each lives in{" "}
          <Code>packages/kit/ui/&lt;Name&gt;</Code>, is described by a contract in <Code>packages/kit/contracts</Code>, and is
          imported from <Code>agentic-ds-kit</Code> — never rebuilt locally.
        </p>
        <p style={para}>
          The design intent is one piece per job. The contracts forbid cousins outright: no local Toggle or ToggleGroup
          (Switch), no Radio or RadioGroupItem (RadioGroup), no RangeSlider or VerticalSlider (a two-value{" "}
          <Code>value</Code> and <Code>orientation</Code> cover those). Every control draws the kit focus ring, exposes
          disabled state, and needs an accessible name — a visible <Code>label</Code>, an <Code>ariaLabel</Code>, or a
          Field label wired through <Code>labelledBy</Code> / <Code>describedBy</Code>.
        </p>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: "var(--space-8)",
            padding: "var(--space-6)",
            background: "var(--bg-canvas)",
            border: "var(--border-width-thin) solid var(--border-divider)",
            borderRadius: "var(--radius-lg)",
          }}
        >
          <Checkbox id="sc-intro-updates" label="Email me product updates" defaultChecked />
          <div style={{ width: 220 }}>
            <Switch id="sc-intro-alerts" label="Deployment alerts" defaultChecked />
          </div>
          <RadioGroup
            name="sc-intro-plan"
            legend="Billing period"
            orientation="horizontal"
            defaultValue="yearly"
            options={[
              { value: "monthly", label: "Monthly" },
              { value: "yearly", label: "Yearly" },
            ]}
          />
          <SegmentedControl
            ariaLabel="Density"
            size="sm"
            defaultValue="default"
            items={[
              { value: "compact", label: "Compact" },
              { value: "default", label: "Default" },
              { value: "comfy", label: "Comfy" },
            ]}
          />
          <ControlledSlider aria-label="Volume" initial={33} width={200} />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
          <div style={{ fontSize: "var(--type-size-body-sm)", fontWeight: "var(--type-weight-strong)" }}>Which one?</div>
          {PICKER.map((row) => (
            <div
              key={row.use}
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 160px",
                gap: "var(--space-4)",
                padding: "var(--space-2) 0",
                borderTop: "var(--border-width-thin) solid var(--border-divider)",
                fontSize: "var(--type-size-body-sm)",
              }}
            >
              <span style={{ color: "var(--text-fg-muted)" }}>{row.need}</span>
              <span style={{ fontFamily: "var(--font-mono)" }}>{row.use}</span>
            </div>
          ))}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "var(--space-3)" }}>
          <StatCard label="Members" value="5" detail="3 atoms · 2 molecules" />
          <StatCard label="Sizes" value="sm · md · lg" detail="SegmentedControl: sm · md · Slider: none" />
          <StatCard label="Call sites" value="181" detail="109 in app/ docs · 72 inside other kit pieces" />
        </div>
      </div>
    </PageFrame>
  );
}
