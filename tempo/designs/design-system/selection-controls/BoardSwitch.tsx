import { Switch } from "../../../../packages/kit/ui/Switch";
import { Code, Demo, PageFrame, PageTitle, Row } from "./Chrome";

export function BoardSwitch() {
  return (
    <PageFrame>
      <PageTitle
        title="Switch"
        description={
          <>
            An on/off setting that takes effect now — a pill track on a <Code>button role=&quot;switch&quot;</Code> with{" "}
            <Code>aria-checked</Code>. If the value only applies on submit, or it is agree-to-terms, use Checkbox.
          </>
        }
      />

      <Row name="States" description="Off and on. Toggling plays a short jelly on the thumb (motion.easeSpring).">
        <Demo label="off">
          <Switch id="sc-sw-off" label="A payment comes in" />
        </Demo>
        <Demo label="on">
          <Switch id="sc-sw-on" label="An invoice is overdue" defaultChecked />
        </Demo>
        <Demo label="disabled">
          <Switch id="sc-sw-dis-off" label="Unread only" disabled />
          <Switch id="sc-sw-dis-on" label="Unread only" disabled defaultChecked />
        </Demo>
      </Row>

      <Row name="Sizes" description="sm, md (default) and lg. Kit tiles and inbox filters use sm.">
        <Demo label="sm">
          <Switch id="sc-sw-sm" size="sm" label="Small" defaultChecked />
        </Demo>
        <Demo label="md">
          <Switch id="sc-sw-md" size="md" label="Medium" defaultChecked />
        </Demo>
        <Demo label="lg">
          <Switch id="sc-sw-lg" size="lg" label="Large" defaultChecked />
        </Demo>
      </Row>

      <Row name="Without visible text" description="In a settings row whose text is elsewhere, drop label and set ariaLabel.">
        <Demo label="ariaLabel">
          <Switch id="sc-sw-aria" ariaLabel="Email me" defaultChecked />
          <Switch id="sc-sw-aria-sm" size="sm" ariaLabel="Sync Slack" defaultChecked />
        </Demo>
      </Row>
    </PageFrame>
  );
}
