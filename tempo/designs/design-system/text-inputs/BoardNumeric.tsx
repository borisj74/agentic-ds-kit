import { NumberInput } from "../../../../packages/kit/ui/NumberInput";
import { CurrencyInput } from "../../../../packages/kit/ui/CurrencyInput";
import { Field } from "../../../../packages/kit/ui/Field";
import { Code, Demo, PageFrame, PageTitle, Row, Slot } from "./Chrome";

export function BoardNumeric() {
  return (
    <PageFrame>
      <PageTitle
        title="Numeric inputs"
        description={
          <>
            <Code>NumberInput</Code> and <Code>CurrencyInput</Code> are one formatted field underneath (
            <Code>FormattedNumberField</Code>): role=spinbutton, locale grouping and decimal mark, arrow keys and steppers move by{" "}
            <Code>step</Code>, and blur clamps to <Code>min</Code>/<Code>max</Code>. Use them instead of{" "}
            <Code>input type=&quot;number&quot;</Code> whenever the format matters.
          </>
        }
      />

      <Row name="NumberInput" description="A quantity, percentage or count. Steppers are on by default; the bound one disables at min or max.">
        <Demo label="default" align="start">
          <Slot width={220}>
            <Field label="Quantity" htmlFor="num-qty">
              <NumberInput id="num-qty" min={1} max={99} step={1} defaultValue={12} />
            </Field>
          </Slot>
        </Demo>
        <Demo label="at max" align="start">
          <Slot width={220}>
            <Field label="Seats" htmlFor="num-max" hint="Your plan allows up to 25.">
              <NumberInput id="num-max" min={1} max={25} defaultValue={25} />
            </Field>
          </Slot>
        </Demo>
        <Demo label="empty" align="start">
          <Slot width={220}>
            <Field label="Max steps" htmlFor="num-empty">
              <NumberInput id="num-empty" min={1} placeholder="No limit" />
            </Field>
          </Slot>
        </Demo>
        <Demo label="no steppers" align="start">
          <Slot width={220}>
            <NumberInput id="num-nostep" steppers={false} defaultValue={1250000} ariaLabel="Monthly tokens" />
          </Slot>
        </Demo>
      </Row>

      <Row name="Locale" description="locale (BCP 47) sets grouping and the decimal mark. Default is the runtime locale.">
        <Demo label="en-US">
          <Slot width={220}>
            <NumberInput id="num-us" locale="en-US" step={0.5} defaultValue={1234.5} ariaLabel="Amount en-US" />
          </Slot>
        </Demo>
        <Demo label="de-DE">
          <Slot width={220}>
            <NumberInput id="num-de" locale="de-DE" step={0.5} defaultValue={1234.5} ariaLabel="Amount de-DE" />
          </Slot>
        </Demo>
      </Row>

      <Row
        name="CurrencyInput"
        description={
          <>
            Money gets a decorative symbol from <Code>currency</Code> (ISO 4217, default USD) and a 0.01 step. Pair it with a
            Select when the person picks the currency — never an Input affix.
          </>
        }
      >
        <Demo label="USD" align="start">
          <Slot width={240}>
            <Field label="Spend cap" htmlFor="cur-usd">
              <CurrencyInput id="cur-usd" currency="USD" min={0} placeholder="No cap" defaultValue={1280} />
            </Field>
          </Slot>
        </Demo>
        <Demo label="EUR · de-DE" align="start">
          <Slot width={240}>
            <CurrencyInput id="cur-eur" currency="EUR" locale="de-DE" defaultValue={49.9} ariaLabel="Price" />
          </Slot>
        </Demo>
        <Demo label="no steppers" align="start">
          <Slot width={240}>
            <Field label="Approval limit" htmlFor="cur-limit">
              <CurrencyInput id="cur-limit" min={0} steppers={false} defaultValue={500} />
            </Field>
          </Slot>
        </Demo>
        <Demo label="error" align="start">
          <Slot width={240}>
            <Field label="Amount" htmlFor="cur-error" error="Enter an amount above 0.">
              <CurrencyInput id="cur-error" min={0} defaultValue={0} />
            </Field>
          </Slot>
        </Demo>
      </Row>
    </PageFrame>
  );
}
