import { Canvas, Storyboard } from "tempo-sdk/canvas";
import { defineAsset } from "tempo-sdk/assets";
import { Button } from "../../../../packages/kit/ui/Button";
import { IconButton } from "../../../../packages/kit/ui/IconButton";
import { ButtonGroup } from "../../../../packages/kit/ui/ButtonGroup";
import { SplitButton } from "../../../../packages/kit/ui/SplitButton";
import { Link } from "../../../../packages/kit/ui/Link";
import { BoardIntro } from "./BoardIntro";
import { BoardAppearanceMode } from "./BoardAppearanceMode";
import { BoardSizes } from "./BoardSizes";
import { BoardStates } from "./BoardStates";
import { BoardIconButtonGroup } from "./BoardIconButtonGroup";
import { BoardSplitButton } from "./BoardSplitButton";
import { BoardLink } from "./BoardLink";
import { BoardDesignSystemDebt } from "./BoardDesignSystemDebt";

export default function ButtonsCanvas() {
  return (
    <Canvas name="Buttons">
      <Storyboard id="ButtonsIntro" name="Buttons & actions — Intro" component={BoardIntro} layout={{ x: 0, y: 0 }} />
      <Storyboard id="ButtonsAppearanceMode" name="Buttons — Appearance × Mode" component={BoardAppearanceMode} layout={{ x: 1100, y: 0 }} />
      <Storyboard id="ButtonsSizes" name="Buttons — Sizes" component={BoardSizes} layout={{ x: 2200, y: 0 }} />
      <Storyboard id="ButtonsStates" name="Buttons — States, Shape, Icons & Shortcut" component={BoardStates} layout={{ x: 3300, y: 0 }} />
      <Storyboard id="ButtonsIconButtonGroup" name="Buttons — IconButton & ButtonGroup" component={BoardIconButtonGroup} layout={{ x: 4400, y: 0 }} />
      <Storyboard id="ButtonsSplitButton" name="Buttons — SplitButton" component={BoardSplitButton} layout={{ x: 5500, y: 0 }} />
      <Storyboard id="ButtonsLinkVariants" name="Buttons — Link Variants" component={BoardLink} layout={{ x: 6600, y: 0 }} />
      <Storyboard id="ButtonsDesignSystemDebt" name="Buttons — Design System Debt" component={BoardDesignSystemDebt} layout={{ x: 7700, y: 0 }} />
    </Canvas>
  );
}

defineAsset(Button, {
  libraries: ["Design System"],
  usageInstructions:
    "Runs an action: form submit, primary workflow step, quieter outline/soft/ghost actions alongside content, destructive actions with mode danger. appearance × mode × size (sm 32, md 36, lg 40). Only one appearance=solid mode=primary per view. Set loading while the action runs; never swap the label for a spinner. Not for navigation (use Link), not for icon-only actions (use IconButton), not for a main action with a menu (use SplitButton).",
  variants: {
    "Solid primary": { props: { children: "Save changes" } },
    "Outline neutral with icon": { props: { appearance: "outline", mode: "neutral", iconStart: "Plus", children: "Add" } },
    "Danger delete": { props: { appearance: "solid", mode: "danger", iconStart: "Trash2", children: "Delete invoice" } },
    "Ask": { props: { appearance: "outline", mode: "neutral", size: "sm", iconStart: "MessageCircle", children: "Ask" } },
  },
});

defineAsset(IconButton, {
  libraries: ["Design System"],
  usageInstructions:
    "Icon-only kit Button for toolbar or row actions where the icon is enough (Download, More, Add) or a compact action beside a field or title; joins in a ButtonGroup. icon and ariaLabel are required; add a kit Tooltip when the icon is not obvious. Not when the action needs a visible label or could be misread (use Button with iconStart), not for navigation (use Link), not for a main action with a menu (use SplitButton).",
  variants: {
    "Outline neutral": { props: { icon: "Download", ariaLabel: "Download", appearance: "outline", mode: "neutral" } },
    "Ghost more": { props: { icon: "Ellipsis", ariaLabel: "More", appearance: "ghost", mode: "neutral" } },
    "Ghost close sm": { props: { icon: "X", ariaLabel: "Close", appearance: "ghost", mode: "neutral", size: "sm" } },
  },
});

defineAsset(ButtonGroup, {
  libraries: ["Design System"],
  usageInstructions:
    "Joined row of 2+ same-size kit Buttons or IconButtons acting as one cluster: a view switch, a confirm/cancel pair, a toolbar. Pass ariaLabel to name the group. Not for unrelated actions (keep separate Buttons), not around Input/Select or other non-Button controls, never nested, never mixed sizes, and not for paging (use Pagination).",
  variants: {
    "Plan period": {
      render: () => (
        <ButtonGroup ariaLabel="Plan period">
          <Button appearance="outline" mode="neutral">Day</Button>
          <Button appearance="outline" mode="neutral">Week</Button>
          <Button appearance="outline" mode="neutral">Month</Button>
        </ButtonGroup>
      ),
    },
    "Invoice icon actions": {
      render: () => (
        <ButtonGroup ariaLabel="Invoice actions">
          <IconButton icon="Download" ariaLabel="Download" appearance="outline" mode="neutral" />
          <IconButton icon="Ellipsis" ariaLabel="More" appearance="outline" mode="neutral" />
          <IconButton icon="Plus" ariaLabel="Add invoice" appearance="outline" mode="neutral" />
        </ButtonGroup>
      ),
    },
    "Confirm pair": {
      render: () => (
        <ButtonGroup ariaLabel="Save changes">
          <Button appearance="outline" mode="neutral">Cancel</Button>
          <Button appearance="solid" mode="primary">Save</Button>
        </ButtonGroup>
      ),
    },
  },
});

defineAsset(SplitButton, {
  libraries: ["Design System"],
  usageInstructions:
    "A main action joined to a chevron that opens a kit DropdownMenu of close alternatives, like Save invoice with Save and send / Save as draft, in a card footer or page header. children is the main label; groups holds the other actions; never repeat the main action in the menu. Not for filters (use FilterButton), a menu with no main action (use DropdownMenu), two or three equal actions (use Buttons or ButtonGroup), or choosing a value (use Select).",
  variants: {
    "Solid primary": {
      props: { children: "Save invoice", groups: [{ items: [{ id: "send", label: "Save and send" }, { id: "draft", label: "Save as draft" }] }] },
    },
    "Outline neutral": {
      props: {
        appearance: "outline",
        mode: "neutral",
        children: "Save invoice",
        groups: [{ items: [{ id: "send", label: "Save and send" }, { id: "draft", label: "Save as draft" }] }],
      },
    },
    "Outline neutral sm": {
      props: {
        size: "sm",
        appearance: "outline",
        mode: "neutral",
        children: "Save invoice",
        groups: [{ items: [{ id: "send", label: "Save and send" }, { id: "draft", label: "Save as draft" }] }],
      },
    },
  },
});

defineAsset(Link, {
  libraries: ["Design System"],
  usageInstructions:
    "Text that navigates to another page, section or site: inline inside running text, standalone on its own line or under a card, external (new tab, icon, screen-reader note), or chip for an announcement pill with a Badge md first. Use linkAs for a router link. Not for actions such as save, delete or open a dialog (use Button), never styled as a Button, not for a list of links with descriptions (use LinkList), and not for primary app navigation (use SideNav, DocsNav or NavigationMenu).",
  variants: {
    Standalone: { props: { href: "/settings/team", variant: "standalone", children: "Manage team" } },
    Inline: { props: { href: "/docs/billing", children: "billing guide" } },
    External: { props: { href: "https://status.example.com", external: true, children: "Status page" } },
  },
});
