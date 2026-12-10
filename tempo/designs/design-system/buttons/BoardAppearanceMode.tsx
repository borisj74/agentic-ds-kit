import { Button } from "../../../../packages/kit/ui/Button";
import { Code, Demo, PageFrame, PageTitle, Row } from "./Chrome";

export function BoardAppearanceMode() {
  return (
    <PageFrame>
      <PageTitle
        title="Appearance × mode"
        description={
          <>
            Appearance is the weight ladder: solid, outline, soft, ghost. Mode is intent: primary, neutral, danger. Any appearance takes any
            mode. Keep one <Code>solid</Code> <Code>primary</Code> per view; everything else steps down.
          </>
        }
      />

      <Row name="Primary" description="Brand-coloured actions. Solid is the one main action; the rest support it.">
        <Demo label="primary">
          <Button appearance="solid" mode="primary">
            Save changes
          </Button>
          <Button appearance="outline" mode="primary">
            Preview
          </Button>
          <Button appearance="soft" mode="primary">
            Duplicate
          </Button>
          <Button appearance="ghost" mode="primary">
            Learn more
          </Button>
        </Demo>
      </Row>

      <Row name="Neutral" description="Toolbars, secondary actions and the Ask button (outline · neutral · sm · MessageCircle).">
        <Demo label="neutral">
          <Button appearance="solid" mode="neutral">
            Export
          </Button>
          <Button appearance="outline" mode="neutral" iconStart="Plus">
            Add
          </Button>
          <Button appearance="soft" mode="neutral">
            Filter
          </Button>
          <Button appearance="ghost" mode="neutral">
            Cancel
          </Button>
        </Demo>
        <Demo label="ask">
          <Button appearance="outline" mode="neutral" size="sm" iconStart="MessageCircle">
            Ask
          </Button>
        </Demo>
      </Row>

      <Row
        name="Danger"
        description={
          <>
            Destructive actions. Labelled solid, outline and soft danger get <Code>TriangleAlert</Code> by default; pass{" "}
            <Code>Trash2</Code> for a delete. Ghost danger gets no automatic icon.
          </>
        }
      >
        <Demo label="danger">
          <Button appearance="solid" mode="danger" iconStart="Trash2">
            Delete invoice
          </Button>
          <Button appearance="outline" mode="danger">
            Revoke key
          </Button>
          <Button appearance="soft" mode="danger">
            Cancel plan
          </Button>
          <Button appearance="ghost" mode="danger">
            Discard
          </Button>
        </Demo>
      </Row>

      <Row
        name="Flat set"
        description={
          <>
            <Code>flat</Code> drops elevation. Combine with solid, outline or soft; flat ghost is coerced to soft.
          </>
        }
      >
        <Demo label="flat">
          <Button flat appearance="solid" mode="primary">
            Save changes
          </Button>
          <Button flat appearance="outline" mode="neutral">
            Export
          </Button>
          <Button flat appearance="soft" mode="neutral">
            Filter
          </Button>
          <Button flat appearance="ghost" mode="neutral">
            Ghost → soft
          </Button>
        </Demo>
      </Row>
    </PageFrame>
  );
}
