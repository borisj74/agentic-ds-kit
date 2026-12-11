import { Button } from "../../../../packages/kit/ui/Button";
import { IconButton } from "../../../../packages/kit/ui/IconButton";
import { ButtonGroup } from "../../../../packages/kit/ui/ButtonGroup";
import { SplitButton } from "../../../../packages/kit/ui/SplitButton";
import { Link } from "../../../../packages/kit/ui/Link";
import { Demo, Gallery, Row } from "./Chrome";

export default function OverviewButtons() {
  return (
    <Gallery
      family="buttons & actions"
      title="Buttons & actions"
      description="Button carries four appearances (solid, outline, soft, ghost) across three modes (primary, neutral, danger) and three sizes. One solid primary Button per view. Icons are Lucide names at the default stroke."
    >
      <Row name="Button" note="appearance × mode">
        <Demo label="primary">
          <Button appearance="solid" mode="primary">Save changes</Button>
          <Button appearance="outline" mode="primary">Preview</Button>
          <Button appearance="soft" mode="primary">Duplicate</Button>
          <Button appearance="ghost" mode="primary">Learn more</Button>
        </Demo>
        <Demo label="neutral">
          <Button appearance="solid" mode="neutral">Export</Button>
          <Button appearance="outline" mode="neutral" iconStart="Download">Download</Button>
          <Button appearance="soft" mode="neutral">Archive</Button>
          <Button appearance="ghost" mode="neutral">Cancel</Button>
        </Demo>
        <Demo label="danger">
          <Button appearance="outline" mode="danger">Delete run</Button>
          <Button appearance="soft" mode="danger">Revoke key</Button>
          <Button appearance="ghost" mode="danger">Discard</Button>
        </Demo>
      </Row>
      <Row name="Button" note="sizes, shape, states">
        <Demo label="sizes">
          <Button size="sm" appearance="outline" mode="neutral">Small</Button>
          <Button size="md" appearance="outline" mode="neutral">Medium</Button>
          <Button size="lg" appearance="outline" mode="neutral">Large</Button>
        </Demo>
        <Demo label="states">
          <Button appearance="outline" mode="neutral" shape="pill">Pill</Button>
          <Button appearance="outline" mode="neutral" loading>Saving</Button>
          <Button appearance="outline" mode="neutral" disabled>Disabled</Button>
          <Button appearance="outline" mode="neutral" shortcut="⌘⏎">Send</Button>
        </Demo>
      </Row>
      <Row name="IconButton · ButtonGroup" note="icon-only actions need ariaLabel">
        <Demo label="icon">
          <IconButton appearance="outline" mode="neutral" icon="Plus" ariaLabel="Add" />
          <IconButton appearance="soft" mode="neutral" icon="Pencil" ariaLabel="Edit" />
          <IconButton appearance="ghost" mode="neutral" icon="Ellipsis" ariaLabel="More" />
          <IconButton appearance="ghost" mode="danger" icon="Trash2" ariaLabel="Delete" />
        </Demo>
        <Demo label="group">
          <ButtonGroup ariaLabel="Invoice actions">
            <IconButton appearance="outline" mode="neutral" icon="Download" ariaLabel="Download" />
            <IconButton appearance="outline" mode="neutral" icon="Ellipsis" ariaLabel="More" />
            <IconButton appearance="outline" mode="neutral" icon="Plus" ariaLabel="Add invoice" />
          </ButtonGroup>
        </Demo>
      </Row>
      <Row name="SplitButton" note="main action + menu of related ones">
        <Demo label="split">
          <SplitButton
            appearance="outline"
            mode="neutral"
            groups={[
              {
                items: [
                  { id: "draft", label: "Save as draft" },
                  { id: "template", label: "Save as template" },
                ],
              },
            ]}
          >
            Save
          </SplitButton>
        </Demo>
      </Row>
      <Row name="Link" note="inline · standalone · chip">
        <Demo label="variants">
          <span style={{ fontSize: 14 }}>
            Read the <Link href="#" variant="inline">usage guide</Link> first.
          </span>
          <Link href="#" variant="standalone">View all runs</Link>
          <Link href="#" variant="chip">Docs</Link>
          <Link href="https://example.com" external>External</Link>
        </Demo>
      </Row>
    </Gallery>
  );
}
