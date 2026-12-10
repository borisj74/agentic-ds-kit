import { SplitButton } from "../../../../packages/kit/ui/SplitButton";
import { Code, Demo, PageFrame, PageTitle, Row } from "./Chrome";

const SAVE_ACTIONS = [{ items: [{ id: "send", label: "Save and send" }, { id: "draft", label: "Save as draft" }] }];

export function BoardSplitButton() {
  return (
    <PageFrame>
      <PageTitle
        title="SplitButton"
        description={
          <>
            A main action joined to a chevron that opens a kit DropdownMenu of related actions. Two native buttons: the main action, named by
            its label, and the chevron, named by <Code>menuLabel</Code> (default &quot;{"{label}"} options&quot;). Use it when one action is
            the usual choice and a few others are close to it. Not for filters (FilterButton), a menu with no main action (DropdownMenu) or
            equal actions (Buttons / ButtonGroup).
          </>
        }
      />

      <Row name="Appearance × mode" description="Both halves take the same appearance and mode as Button.">
        <Demo label="solid">
          <SplitButton groups={SAVE_ACTIONS}>Save invoice</SplitButton>
        </Demo>
        <Demo label="outline">
          <SplitButton appearance="outline" mode="neutral" groups={SAVE_ACTIONS}>
            Save invoice
          </SplitButton>
        </Demo>
        <Demo label="soft">
          <SplitButton appearance="soft" mode="neutral" groups={SAVE_ACTIONS}>
            Save invoice
          </SplitButton>
        </Demo>
      </Row>

      <Row name="Sizes" description="Both parts use control-height; the chevron part is a square.">
        <Demo label="sm">
          <SplitButton size="sm" appearance="outline" mode="neutral" groups={SAVE_ACTIONS}>
            Save invoice
          </SplitButton>
        </Demo>
        <Demo label="md">
          <SplitButton size="md" appearance="outline" mode="neutral" groups={SAVE_ACTIONS}>
            Save invoice
          </SplitButton>
        </Demo>
        <Demo label="lg">
          <SplitButton size="lg" appearance="outline" mode="neutral" groups={SAVE_ACTIONS}>
            Save invoice
          </SplitButton>
        </Demo>
      </Row>

      <Row
        name="States & icon"
        description={
          <>
            <Code>loading</Code> runs the main action and the menu still opens; <Code>disabled</Code> disables both parts.{" "}
            <Code>iconStart</Code> sits on the main action.
          </>
        }
      >
        <Demo label="iconStart">
          <SplitButton appearance="outline" mode="neutral" iconStart="Save" groups={SAVE_ACTIONS}>
            Save invoice
          </SplitButton>
        </Demo>
        <Demo label="loading">
          <SplitButton appearance="outline" mode="neutral" loading groups={SAVE_ACTIONS}>
            Save invoice
          </SplitButton>
        </Demo>
        <Demo label="disabled">
          <SplitButton appearance="outline" mode="neutral" disabled groups={SAVE_ACTIONS}>
            Save invoice
          </SplitButton>
        </Demo>
      </Row>
    </PageFrame>
  );
}
