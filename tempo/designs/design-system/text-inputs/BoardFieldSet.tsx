import { Input } from "../../../../packages/kit/ui/Input";
import { Textarea } from "../../../../packages/kit/ui/Textarea";
import { Field } from "../../../../packages/kit/ui/Field";
import { FieldSet } from "../../../../packages/kit/ui/FieldSet";
import { NumberInput } from "../../../../packages/kit/ui/NumberInput";
import { CurrencyInput } from "../../../../packages/kit/ui/CurrencyInput";
import { Code, PageFrame, PageTitle, Row } from "./Chrome";

export function BoardFieldSet() {
  return (
    <PageFrame width={1100}>
      <PageTitle
        title="Grouping with FieldSet"
        description={
          <>
            <Code>Field</Code> labels one control; <Code>FieldSet</Code> groups related Fields under a <Code>legend</Code> — it is
            the kit&apos;s form group, so there is no Form, FormItem or FieldGroup. The <Code>description</Code> is linked with
            aria-describedby and read with the legend on first focus.
          </>
        }
      />

      <Row name="stack (default)" description="Legend and description above the fields. Billing and profile groups in a form.">
        <div style={{ maxWidth: 420 }}>
          <FieldSet legend="Billing address" description="Used on invoices and receipts.">
            <Field label="Street" htmlFor="fs-street">
              <Input id="fs-street" defaultValue="221B Baker Street" />
            </Field>
            <Field label="City" htmlFor="fs-city">
              <Input id="fs-city" defaultValue="London" />
            </Field>
            <Field label="Postcode" htmlFor="fs-postcode" error="Enter a postcode like NW1 6XE.">
              <Input id="fs-postcode" defaultValue="NW1" />
            </Field>
          </FieldSet>
        </div>
      </Row>

      <Row
        name="side"
        description="Legend and description in a fixed left column, fields 48px to the right. For the groups of a wide settings form; stacks under 40rem."
      >
        <FieldSet layout="side" legend="Limits" description="Optional. The agent stops when it reaches one.">
          <Field label="Spend cap" htmlFor="fs-spend">
            <CurrencyInput id="fs-spend" min={0} placeholder="No cap" />
          </Field>
          <Field label="Minutes" htmlFor="fs-minutes">
            <NumberInput id="fs-minutes" min={1} placeholder="No limit" />
          </Field>
        </FieldSet>
      </Row>

      <Row name="disabled" description="disabled on the fieldset is native: it disables every control inside at once. Textarea greys out; Input keeps its enabled frame (see Design System Debt).">
        <div style={{ maxWidth: 420 }}>
          <FieldSet legend="Profile" description="Managed by your identity provider." disabled>
            <Field label="Display name" htmlFor="fs-name">
              <Input id="fs-name" defaultValue="Ada Lovelace" />
            </Field>
            <Field label="Bio" htmlFor="fs-bio" optional>
              <Textarea id="fs-bio" rows={2} defaultValue="Analyst. Writes the first programs." />
            </Field>
          </FieldSet>
        </div>
      </Row>
    </PageFrame>
  );
}
