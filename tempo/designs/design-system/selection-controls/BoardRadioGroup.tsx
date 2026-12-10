import { RadioGroup } from "../../../../packages/kit/ui/RadioGroup";
import { Code, Demo, PageFrame, PageTitle, Row } from "./Chrome";

const PERIOD = [
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
];

const SPEED = [
  { value: "standard", label: "Standard" },
  { value: "express", label: "Express" },
  { value: "overnight", label: "Overnight" },
];

export function BoardRadioGroup() {
  return (
    <PageFrame>
      <PageTitle
        title="RadioGroup"
        description={
          <>
            Exactly one option from a small set that stays visible. One piece: a <Code>fieldset</Code> with{" "}
            <Code>role=&quot;radiogroup&quot;</Code>, named by its legend, holding native radios under a custom circle. Long
            lists go to Select; plans with a price go to TileGroup.
          </>
        }
      />

      <Row name="Orientation" description="Vertical is the default. Horizontal suits two or three short labels.">
        <Demo label="vertical" align="start">
          <RadioGroup name="sc-rg-speed" legend="Speed" defaultValue="standard" options={SPEED} />
        </Demo>
        <Demo label="horizontal">
          <RadioGroup name="sc-rg-period" legend="Billing period" orientation="horizontal" defaultValue="yearly" options={PERIOD} />
        </Demo>
      </Row>

      <Row name="Sizes" description="sm, md (default) and lg. Filter popovers in the kit use sm.">
        <Demo label="sm">
          <RadioGroup name="sc-rg-sm" legend="Billing period" size="sm" orientation="horizontal" defaultValue="yearly" options={PERIOD} />
        </Demo>
        <Demo label="md">
          <RadioGroup name="sc-rg-md" legend="Billing period" size="md" orientation="horizontal" defaultValue="yearly" options={PERIOD} />
        </Demo>
        <Demo label="lg">
          <RadioGroup name="sc-rg-lg" legend="Billing period" size="lg" orientation="horizontal" defaultValue="yearly" options={PERIOD} />
        </Demo>
      </Row>

      <Row name="Hint, error, disabled" description="hint and error render under the group and become its aria-describedby; error also sets aria-invalid on the group and tints the radios. disabled locks the whole group; option.disabled locks one.">
        <Demo label="hint" align="start">
          <RadioGroup name="sc-rg-hint" legend="Speed" hint="Express ships the same day before 2pm." defaultValue="standard" options={SPEED} />
        </Demo>
        <Demo label="error" align="start">
          <RadioGroup name="sc-rg-err" legend="Speed" error="Pick a delivery speed." options={SPEED} />
        </Demo>
        <Demo label="disabled" align="start">
          <RadioGroup name="sc-rg-dis" legend="Speed" disabled defaultValue="standard" options={SPEED} />
          <RadioGroup
            name="sc-rg-dis-one"
            legend="Speed"
            defaultValue="standard"
            options={[...SPEED.slice(0, 2), { value: "overnight", label: "Overnight", disabled: true }]}
          />
        </Demo>
      </Row>

      <Row name="Card layout" description="layout=&quot;card&quot; draws bordered rows with the radio on the right, an optional description, badge, and a decorative leading icon or avatar (avatar wins). The label alone names each radio.">
        <Demo label="icons" align="start">
          <div style={{ width: 420 }}>
            <RadioGroup
              name="sc-rg-notify"
              legend="Notify me about"
              layout="card"
              defaultValue="mentions"
              options={[
                { value: "all", label: "Everything", description: "Every run, comment and mention.", icon: "Bell" },
                { value: "mentions", label: "Mentions only", description: "When someone names you.", icon: "MessageCircle" },
                { value: "none", label: "Nothing", description: "Check the inbox yourself.", icon: "Moon" },
              ]}
            />
          </div>
        </Demo>
        <Demo label="avatar · badge" align="start">
          <div style={{ width: 420 }}>
            <RadioGroup
              name="sc-rg-assignee"
              legend="Assignee"
              layout="card"
              size="sm"
              defaultValue="maya"
              options={[
                { value: "maya", label: "Maya Chen", description: "maya@northwind.dev", avatar: { initials: "MC" }, badge: "Recommended" },
                { value: "iris", label: "Iris Okafor", description: "iris@northwind.dev", avatar: { initials: "IO" } },
              ]}
            />
          </div>
        </Demo>
      </Row>
    </PageFrame>
  );
}
