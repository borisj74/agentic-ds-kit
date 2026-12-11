import { Input } from "../../../../packages/kit/ui/Input";
import { Textarea } from "../../../../packages/kit/ui/Textarea";
import { Field } from "../../../../packages/kit/ui/Field";
import { Code, Demo, PageFrame, PageTitle, Row, Slot } from "./Chrome";

export function BoardStates() {
  return (
    <PageFrame>
      <PageTitle
        title="States"
        description={
          <>
            State lives on the control as booleans (<Code>disabled</Code>, <Code>error</Code>) and on the Field as words (
            <Code>hint</Code>, <Code>error</Code>, <Code>success</Code>, <Code>changed</Code>). Give Field an error string and it
            sets <Code>error</Code> on the child for you — never colour alone, always an icon plus words.
          </>
        }
      />

      <Row
        name="Interaction"
        description={
          <>
            Hover and focus are real CSS states. The <Code>demo</Code> prop pins them for docs and canvases only.
          </>
        }
      >
        <Demo label="default">
          <Slot>
            <Input id="state-default" placeholder="ada@example.com" />
          </Slot>
        </Demo>
        <Demo label="filled">
          <Slot>
            <Input id="state-filled" defaultValue="ada@example.com" />
          </Slot>
        </Demo>
        <Demo label="hover">
          <Slot>
            <Input id="state-hover" demo="hover" defaultValue="ada@example.com" />
          </Slot>
        </Demo>
        <Demo label="focus">
          <Slot>
            <Input id="state-focus" demo="focus" defaultValue="ada@example.com" />
          </Slot>
        </Demo>
        <Demo label="disabled">
          <Slot>
            <Input id="state-disabled" disabled defaultValue="ada@example.com" />
          </Slot>
        </Demo>
      </Row>

      <Row name="Field messages" description="Hint stays under the control. Error wins over success; both go under the hint and into describedBy.">
        <Demo label="hint" align="start">
          <Slot width={320}>
            <Field label="Email" htmlFor="state-f-hint" hint="We'll send receipts to this address.">
              <Input id="state-f-hint" type="email" placeholder="ada@example.com" />
            </Field>
          </Slot>
        </Demo>
        <Demo label="error" align="start">
          <Slot width={320}>
            <Field label="Email" htmlFor="state-f-error" error="Enter a valid email.">
              <Input id="state-f-error" type="email" defaultValue="ada@" />
            </Field>
          </Slot>
        </Demo>
        <Demo label="success" align="start">
          <Slot width={320}>
            <Field label="Email" htmlFor="state-f-success" hint="We'll send receipts to this address." success="Email verified">
              <Input id="state-f-success" type="email" defaultValue="ada@example.com" />
            </Field>
          </Slot>
        </Demo>
      </Row>

      <Row
        name="Field markers"
        description={
          <>
            <Code>optional</Code> marks the rarer kind (no asterisks). <Code>changed</Code> adds “Edited” and the old value goes in
            hint. <Code>help</Code> puts a HelpPopover beside the label.
          </>
        }
      >
        <Demo label="optional" align="start">
          <Slot width={320}>
            <Field label="VAT number" htmlFor="state-f-opt" hint="Printed on invoices when set" optional>
              <Input id="state-f-opt" placeholder="GB123456789" />
            </Field>
          </Slot>
        </Demo>
        <Demo label="changed" align="start">
          <Slot width={320}>
            <Field label="Company" htmlFor="state-f-changed" changed hint={'Was "Northwind Traders Ltd"'}>
              <Input id="state-f-changed" defaultValue="Northwind Traders" />
            </Field>
          </Slot>
        </Demo>
        <Demo label="help" align="start">
          <Slot width={320}>
            <Field
              label="Workspace URL"
              htmlFor="state-f-help"
              help="People use this address to sign in. Changing it breaks old links."
            >
              <Input id="state-f-help" start="acme.app/" defaultValue="northwind" />
            </Field>
          </Slot>
        </Demo>
      </Row>

      <Row name="Label position" description="top is the default. start puts the label in a left column for compact settings rows.">
        <Demo label="top" align="start">
          <Slot width={320}>
            <Field label="Display name" htmlFor="state-pos-top">
              <Input id="state-pos-top" defaultValue="Ada Lovelace" />
            </Field>
          </Slot>
        </Demo>
        <Demo label="start" align="start">
          <Slot width={420}>
            <Field label="Display name" htmlFor="state-pos-start" labelPosition="start">
              <Input id="state-pos-start" defaultValue="Ada Lovelace" />
            </Field>
          </Slot>
        </Demo>
      </Row>

      <Row name="Textarea" description="Same booleans as Input; error is set by Field.">
        <Demo label="error" align="start">
          <Slot width={420}>
            <Field label="Goal" htmlFor="state-ta-error" hint="One sentence on what the agent should do." error="Add a goal.">
              <Textarea id="state-ta-error" rows={2} />
            </Field>
          </Slot>
        </Demo>
        <Demo label="disabled" align="start">
          <Slot width={420}>
            <Textarea id="state-ta-disabled" rows={2} disabled defaultValue="Reconcile last month's invoices." />
          </Slot>
        </Demo>
      </Row>
    </PageFrame>
  );
}
