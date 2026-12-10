import { Input } from "../../../../packages/kit/ui/Input";
import { Textarea } from "../../../../packages/kit/ui/Textarea";
import { NumberInput } from "../../../../packages/kit/ui/NumberInput";
import { TagInput } from "../../../../packages/kit/ui/TagInput";
import { InputOTP } from "../../../../packages/kit/ui/InputOTP";
import { Code, Demo, PageFrame, PageTitle, Row, Slot } from "./Chrome";

export function BoardSizes() {
  return (
    <PageFrame>
      <PageTitle
        title="Sizes"
        description={
          <>
            Every text control takes the same <Code>size</Code> axis — <Code>sm</Code>, <Code>md</Code> (default),{" "}
            <Code>lg</Code> — mapped to <Code>--control-height-sm/md/lg</Code> (32 / 36 / 40), the same frame Button and Select
            use, so a field and its joined action always line up.
          </>
        }
      />

      <Row name="Input" description="md is the default. sm for dense tables and toolbars (DataGrid edits cells at sm); lg for roomy sign-in forms.">
        <Demo label="sm · 32">
          <Slot>
            <Input id="size-input-sm" size="sm" iconStart="Search" placeholder="Search agents" />
          </Slot>
        </Demo>
        <Demo label="md · 36">
          <Slot>
            <Input id="size-input-md" size="md" iconStart="Search" placeholder="Search agents" />
          </Slot>
        </Demo>
        <Demo label="lg · 40">
          <Slot>
            <Input id="size-input-lg" size="lg" iconStart="Search" placeholder="Search agents" />
          </Slot>
        </Demo>
      </Row>

      <Row name="Number & tags" description="NumberInput, CurrencyInput and TagInput share the 32 / 36 / 40 frame. TagInput's lg keeps md tags.">
        <Demo label="sm">
          <Slot width={160}>
            <NumberInput id="size-num-sm" size="sm" defaultValue={12} min={0} max={99} />
          </Slot>
          <Slot>
            <TagInput id="size-tag-sm" size="sm" defaultValue={["billing", "priority"]} />
          </Slot>
        </Demo>
        <Demo label="md">
          <Slot width={160}>
            <NumberInput id="size-num-md" size="md" defaultValue={12} min={0} max={99} />
          </Slot>
          <Slot>
            <TagInput id="size-tag-md" size="md" defaultValue={["billing", "priority"]} />
          </Slot>
        </Demo>
        <Demo label="lg">
          <Slot width={160}>
            <NumberInput id="size-num-lg" size="lg" defaultValue={12} min={0} max={99} />
          </Slot>
          <Slot>
            <TagInput id="size-tag-lg" size="lg" defaultValue={["billing", "priority"]} />
          </Slot>
        </Demo>
      </Row>

      <Row name="Textarea" description="Size sets the minimum height (80 / 104 / 128) and type size; rows can add more. Resizes vertically.">
        <Demo label="sm" align="start">
          <Slot width={420}>
            <Textarea id="size-ta-sm" size="sm" placeholder="Add a note..." />
          </Slot>
        </Demo>
        <Demo label="md" align="start">
          <Slot width={420}>
            <Textarea id="size-ta-md" size="md" placeholder="Add a note..." />
          </Slot>
        </Demo>
        <Demo label="lg" align="start">
          <Slot width={420}>
            <Textarea id="size-ta-lg" size="lg" placeholder="Add a note..." />
          </Slot>
        </Demo>
      </Row>

      <Row name="InputOTP" description="Slot size follows the same three steps; the group separator icon scales 12 / 16 / 18.">
        <Demo label="sm">
          <InputOTP id="size-otp-sm" size="sm" defaultValue="4821" />
        </Demo>
        <Demo label="md">
          <InputOTP id="size-otp-md" size="md" defaultValue="4821" />
        </Demo>
        <Demo label="lg">
          <InputOTP id="size-otp-lg" size="lg" defaultValue="4821" />
        </Demo>
      </Row>
    </PageFrame>
  );
}
