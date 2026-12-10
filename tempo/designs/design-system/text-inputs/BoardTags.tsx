import { TagInput } from "../../../../packages/kit/ui/TagInput";
import { Field } from "../../../../packages/kit/ui/Field";
import { Code, Demo, PageFrame, PageTitle, Row, Slot } from "./Chrome";

export function BoardTags() {
  return (
    <PageFrame>
      <PageTitle
        title="Tags"
        description={
          <>
            <Code>TagInput</Code> collects free-form labels the person creates: Enter or a delimiter adds one, duplicates are
            refused out loud, and Backspace on an empty query highlights then removes the last tag. Tags are kit{" "}
            <Code>Tag</Code>s. For a fixed option list use MultiSelect instead.
          </>
        }
      />

      <Row name="Basics" description="Uncontrolled with defaultValue, or controlled with value + onChange. The placeholder shows only while empty.">
        <Demo label="empty" align="start">
          <Slot width={360}>
            <Field label="Keywords" htmlFor="tags-empty">
              <TagInput id="tags-empty" />
            </Field>
          </Slot>
        </Demo>
        <Demo label="filled" align="start">
          <Slot width={360}>
            <Field label="Keywords" htmlFor="tags-filled" hint="Press Enter or comma to add.">
              <TagInput id="tags-filled" defaultValue={["billing", "priority", "q3"]} />
            </Field>
          </Slot>
        </Demo>
      </Row>

      <Row
        name="Limits & suggestions"
        description={
          <>
            <Code>maxTags</Code> shows a count (3/5) and blocks adds past it with a message. <Code>suggestions</Code> open a
            listbox while typing — help, not a fixed list.
          </>
        }
      >
        <Demo label="maxTags" align="start">
          <Slot width={360}>
            <Field label="Labels" htmlFor="tags-max">
              <TagInput id="tags-max" maxTags={5} defaultValue={["urgent", "vip", "renewal"]} />
            </Field>
          </Slot>
        </Demo>
        <Demo label="suggestions" align="start">
          <Slot width={360}>
            <Field label="Teams" htmlFor="tags-suggest" hint="Start typing for suggestions.">
              <TagInput id="tags-suggest" suggestions={["Finance", "Support", "Sales", "Engineering"]} defaultValue={["Finance"]} />
            </Field>
          </Slot>
        </Demo>
      </Row>

      <Row
        name="States"
        description="error comes from Field. disabled greys the frame and the text input — but the tags' remove buttons stay live (see Design System Debt)."
      >
        <Demo label="error" align="start">
          <Slot width={360}>
            <Field label="Keywords" htmlFor="tags-error" error="Add at least one keyword.">
              <TagInput id="tags-error" />
            </Field>
          </Slot>
        </Demo>
        <Demo label="disabled" align="start">
          <Slot width={360}>
            <TagInput id="tags-disabled" disabled defaultValue={["billing", "priority"]} ariaLabel="Keywords" />
          </Slot>
        </Demo>
      </Row>
    </PageFrame>
  );
}
