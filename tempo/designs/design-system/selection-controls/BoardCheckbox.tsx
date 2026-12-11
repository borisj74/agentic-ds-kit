import { Checkbox } from "../../../../packages/kit/ui/Checkbox";
import { Code, Demo, PageFrame, PageTitle, Row } from "./Chrome";

export function BoardCheckbox() {
  return (
    <PageFrame>
      <PageTitle
        title="Checkbox"
        description={
          <>
            An independent boolean or a confirmation that is not a submit. A native <Code>input type=&quot;checkbox&quot;</Code>{" "}
            under a styled box, so it submits with forms. Not for one-of-many (RadioGroup) or instant settings (Switch).
          </>
        }
      />

      <Row name="States" description="Unchecked, checked and indeterminate. Indeterminate sets input.indeterminate and aria-checked=mixed — use it for a parent row whose children are partly selected.">
        <Demo label="unchecked">
          <Checkbox id="sc-cb-off" label="Same as shipping address" />
        </Demo>
        <Demo label="checked">
          <Checkbox id="sc-cb-on" label="Same as shipping address" defaultChecked />
        </Demo>
        <Demo label="indeterminate">
          <Checkbox id="sc-cb-mixed" label="Select all files" indeterminate />
        </Demo>
      </Row>

      <Row name="Disabled & error" description="disabled is exposed on the input. error tints the box and sets aria-invalid; the message itself comes from Field via describedBy.">
        <Demo label="disabled">
          <Checkbox id="sc-cb-dis-off" label="Locked option" disabled />
          <Checkbox id="sc-cb-dis-on" label="Locked option" disabled defaultChecked />
        </Demo>
        <Demo label="error">
          <Checkbox id="sc-cb-err" label="I agree to the terms" error />
        </Demo>
      </Row>

      <Row name="Sizes" description="sm, md (default) and lg. The check icon is 12px at sm and md, 16px at lg.">
        <Demo label="sm">
          <Checkbox id="sc-cb-sm" size="sm" label="Send me product updates" defaultChecked />
        </Demo>
        <Demo label="md">
          <Checkbox id="sc-cb-md" size="md" label="Send me product updates" defaultChecked />
        </Demo>
        <Demo label="lg">
          <Checkbox id="sc-cb-lg" size="lg" label="Send me product updates" defaultChecked />
        </Demo>
      </Row>

      <Row name="Without visible text" description="Table rows and icon-only slots drop label and must set ariaLabel. Never ship one unlabeled.">
        <Demo label="ariaLabel">
          <Checkbox id="sc-cb-row-1" ariaLabel="Select row" />
          <Checkbox id="sc-cb-row-2" ariaLabel="Select row" defaultChecked />
          <Checkbox id="sc-cb-row-3" ariaLabel="Select all rows" indeterminate />
        </Demo>
      </Row>
    </PageFrame>
  );
}
