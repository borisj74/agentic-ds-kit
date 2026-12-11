import { Input } from "../../../../packages/kit/ui/Input";
import { Textarea } from "../../../../packages/kit/ui/Textarea";
import { Field } from "../../../../packages/kit/ui/Field";
import { NumberInput } from "../../../../packages/kit/ui/NumberInput";
import { TagInput } from "../../../../packages/kit/ui/TagInput";
import { Gallery, Row } from "./Chrome";

const col = { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--space-5)" } as const;

export default function OverviewTextInputs() {
  return (
    <Gallery
      family="text inputs & fields"
      title="Text inputs & fields"
      description="Every input sits inside a Field, which owns the label, hint, error and success text. Inputs carry three sizes and an error flag; the message itself always lives on the Field."
    >
      <Row name="Field + Input" note="label, hint, error, success">
        <div style={col}>
          <Field label="Workspace name" htmlFor="ov-in-1" hint="Shown to your team">
            <Input id="ov-in-1" defaultValue="Acme Ops" />
          </Field>
          <Field label="Email" htmlFor="ov-in-2" error="Enter a valid email address">
            <Input id="ov-in-2" type="email" defaultValue="ana@" error />
          </Field>
          <Field label="Slug" htmlFor="ov-in-3" success="Available">
            <Input id="ov-in-3" defaultValue="acme-ops" />
          </Field>
          <Field label="API key" htmlFor="ov-in-4" optional>
            <Input id="ov-in-4" placeholder="sk-…" disabled />
          </Field>
        </div>
      </Row>
      <Row name="Input" note="sm · md · lg, search">
        <div style={col}>
          <Input id="ov-in-sm" size="sm" placeholder="Small" aria-label="Small" />
          <Input id="ov-in-md" size="md" placeholder="Medium" aria-label="Medium" />
          <Input id="ov-in-lg" size="lg" placeholder="Large" aria-label="Large" />
          <Input id="ov-in-search" type="search" placeholder="Search runs" aria-label="Search runs" />
        </div>
      </Row>
      <Row name="Textarea" note="multi-line">
        <Field label="Instructions" htmlFor="ov-ta-1" hint="Plain language works best">
          <Textarea id="ov-ta-1" rows={3} defaultValue="Summarize failed runs every morning and flag anything over budget." />
        </Field>
      </Row>
      <Row name="NumberInput · TagInput" note="numeric and multi-value">
        <div style={col}>
          <Field label="Max retries" htmlFor="ov-num-1">
            <NumberInput id="ov-num-1" defaultValue={3} min={0} max={10} />
          </Field>
          <Field label="Labels" htmlFor="ov-tag-1">
            <TagInput id="ov-tag-1" defaultValue={["billing", "urgent"]} />
          </Field>
        </div>
      </Row>
    </Gallery>
  );
}
