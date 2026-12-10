import { Button } from "../../../../packages/kit/ui/Button";
import { IconButton } from "../../../../packages/kit/ui/IconButton";
import { Code, Demo, PageFrame, PageTitle, Row } from "./Chrome";

export function BoardSizes() {
  return (
    <PageFrame>
      <PageTitle
        title="Sizes"
        description={
          <>
            Three heights from <Code>--control-height-*</Code>: sm 32, md 36 (default), lg 40, the same as Input, Select and FilterButton
            so a Button lines up with the field beside it. Icons scale with it (14 / 16 / 18). Icon-only is a square of that height.
          </>
        }
      />

      <Row name="The ramp" description="md is the default. Pick by the fields and density around it.">
        <Demo label="sm · 32">
          <Button size="sm" iconStart="Plus">
            New invoice
          </Button>
          <Button size="sm" appearance="outline" mode="neutral">
            Cancel
          </Button>
          <IconButton size="sm" icon="Ellipsis" ariaLabel="More" appearance="ghost" mode="neutral" />
        </Demo>
        <Demo label="md · 36">
          <Button size="md" iconStart="Plus">
            New invoice
          </Button>
          <Button size="md" appearance="outline" mode="neutral">
            Cancel
          </Button>
          <IconButton size="md" icon="Ellipsis" ariaLabel="More" appearance="ghost" mode="neutral" />
        </Demo>
        <Demo label="lg · 40">
          <Button size="lg" iconStart="Plus">
            New invoice
          </Button>
          <Button size="lg" appearance="outline" mode="neutral">
            Cancel
          </Button>
          <IconButton size="lg" icon="Ellipsis" ariaLabel="More" appearance="ghost" mode="neutral" />
        </Demo>
      </Row>

      <Row
        name="Block"
        description={
          <>
            <Code>block</Code> fills the parent width, for narrow forms and stacked mobile footers.
          </>
        }
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-3)", width: 320 }}>
          <Button block>Sign in</Button>
          <Button block appearance="outline" mode="neutral">
            Create account
          </Button>
        </div>
      </Row>
    </PageFrame>
  );
}
