import { Button } from "../../../../packages/kit/ui/Button";
import { IconButton } from "../../../../packages/kit/ui/IconButton";
import { ButtonGroup } from "../../../../packages/kit/ui/ButtonGroup";
import { Code, Demo, PageFrame, PageTitle, Row } from "./Chrome";

export function BoardIconButtonGroup() {
  return (
    <PageFrame>
      <PageTitle
        title="IconButton & ButtonGroup"
        description={
          <>
            IconButton is a kit Button with an icon and no label: <Code>icon</Code> and <Code>ariaLabel</Code> are required, and the
            label-only props (children, iconStart, iconEnd, shortcut, block) are left out. ButtonGroup joins two or more same-size kit
            Buttons into one <Code>role=&quot;group&quot;</Code> cluster with shared edges.
          </>
        }
      />

      <Row name="IconButton" description="Toolbars usually use outline or ghost with mode neutral. Add a kit Tooltip when the icon is not obvious.">
        <Demo label="outline">
          <IconButton icon="Download" ariaLabel="Download" appearance="outline" mode="neutral" />
          <IconButton icon="Pencil" ariaLabel="Edit" appearance="outline" mode="neutral" />
          <IconButton icon="Ellipsis" ariaLabel="More" appearance="outline" mode="neutral" />
        </Demo>
        <Demo label="ghost">
          <IconButton icon="Copy" ariaLabel="Copy" appearance="ghost" mode="neutral" />
          <IconButton icon="Settings" ariaLabel="Settings" appearance="ghost" mode="neutral" />
          <IconButton icon="X" ariaLabel="Close" appearance="ghost" mode="neutral" />
        </Demo>
        <Demo label="other">
          <IconButton icon="Plus" ariaLabel="Add invoice" appearance="soft" mode="primary" />
          <IconButton icon="Trash2" ariaLabel="Delete" appearance="soft" mode="danger" />
          <IconButton icon="Plus" ariaLabel="Add" shape="pill" appearance="outline" mode="neutral" />
          <IconButton icon="Download" ariaLabel="Download" loading appearance="outline" mode="neutral" />
          <IconButton icon="Download" ariaLabel="Download" disabled appearance="outline" mode="neutral" />
        </Demo>
      </Row>

      <Row name="ButtonGroup · labels" description="A view switch or a toolbar of same-size Buttons. Never mix sizes or nest groups.">
        <Demo label="period">
          <ButtonGroup ariaLabel="Plan period">
            <Button appearance="outline" mode="neutral">
              Day
            </Button>
            <Button appearance="outline" mode="neutral">
              Week
            </Button>
            <Button appearance="outline" mode="neutral">
              Month
            </Button>
          </ButtonGroup>
        </Demo>
        <Demo label="sm">
          <ButtonGroup ariaLabel="Text alignment">
            <Button size="sm" appearance="outline" mode="neutral" iconStart="AlignLeft">
              Left
            </Button>
            <Button size="sm" appearance="outline" mode="neutral" iconStart="AlignCenter">
              Center
            </Button>
            <Button size="sm" appearance="outline" mode="neutral" iconStart="AlignRight">
              Right
            </Button>
          </ButtonGroup>
        </Demo>
      </Row>

      <Row name="ButtonGroup · icons" description="IconButtons join the same way. This is the IconButton contract snippet.">
        <Demo label="actions">
          <ButtonGroup ariaLabel="Invoice actions">
            <IconButton icon="Download" ariaLabel="Download" appearance="outline" mode="neutral" />
            <IconButton icon="Ellipsis" ariaLabel="More" appearance="outline" mode="neutral" />
            <IconButton icon="Plus" ariaLabel="Add invoice" appearance="outline" mode="neutral" />
          </ButtonGroup>
        </Demo>
      </Row>

      <Row
        name="ButtonGroup · confirm pair"
        description="Split confirm/cancel that reads as one cluster. The solid primary here is the one for the view. Only kit Buttons go inside: no Inputs or Selects."
      >
        <Demo label="confirm">
          <ButtonGroup ariaLabel="Save changes">
            <Button appearance="outline" mode="neutral">
              Cancel
            </Button>
            <Button appearance="solid" mode="primary">
              Save
            </Button>
          </ButtonGroup>
        </Demo>
      </Row>
    </PageFrame>
  );
}
