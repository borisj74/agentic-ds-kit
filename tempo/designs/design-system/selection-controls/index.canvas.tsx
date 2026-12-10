import { Canvas, Storyboard } from "tempo-sdk/canvas";
import { defineAsset } from "tempo-sdk/assets";
import { Checkbox } from "../../../../packages/kit/ui/Checkbox";
import { RadioGroup } from "../../../../packages/kit/ui/RadioGroup";
import { Switch } from "../../../../packages/kit/ui/Switch";
import { Slider } from "../../../../packages/kit/ui/Slider";
import { SegmentedControl } from "../../../../packages/kit/ui/SegmentedControl";
import { BoardIntro } from "./BoardIntro";
import { BoardCheckbox } from "./BoardCheckbox";
import { BoardRadioGroup } from "./BoardRadioGroup";
import { BoardSwitch } from "./BoardSwitch";
import { BoardSlider } from "./BoardSlider";
import { BoardSegmentedControl } from "./BoardSegmentedControl";
import { BoardDesignSystemDebt } from "./BoardDesignSystemDebt";

export default function SelectionControlsCanvas() {
  return (
    <Canvas name="Selection Controls">
      <Storyboard
        id="SelectionControlsIntro"
        name="Selection Controls — Intro"
        component={BoardIntro}
        layout={{ x: 0, y: 0 }}
      />
      <Storyboard
        id="SelectionControlsCheckbox"
        name="Selection Controls — Checkbox"
        component={BoardCheckbox}
        layout={{ x: 960, y: 0 }}
      />
      <Storyboard
        id="SelectionControlsRadioGroup"
        name="Selection Controls — RadioGroup"
        component={BoardRadioGroup}
        layout={{ x: 1920, y: 0 }}
      />
      <Storyboard
        id="SelectionControlsSwitch"
        name="Selection Controls — Switch"
        component={BoardSwitch}
        layout={{ x: 2880, y: 0 }}
      />
      <Storyboard
        id="SelectionControlsSlider"
        name="Selection Controls — Slider"
        component={BoardSlider}
        layout={{ x: 3840, y: 0 }}
      />
      <Storyboard
        id="SelectionControlsSegmentedControl"
        name="Selection Controls — SegmentedControl"
        component={BoardSegmentedControl}
        layout={{ x: 4800, y: 0 }}
      />
      <Storyboard
        id="SelectionControlsDesignSystemDebt"
        name="Selection Controls — Design System Debt"
        component={BoardDesignSystemDebt}
        layout={{ x: 5760, y: 0 }}
      />
    </Canvas>
  );
}

defineAsset(Checkbox, {
  libraries: ["Design System"],
  usageInstructions:
    "Independent boolean or a confirmation that is not a submit (agree to terms, same-as-shipping, table row select with ariaLabel). Submits with forms as a native checkbox. Not for one-of-many (use RadioGroup), immediate on/off settings (use Switch), or submit actions (use Button). Always give label or ariaLabel.",
  variants: {
    Default: { props: { id: "updates", label: "Send me product updates", defaultChecked: true } },
    Unchecked: { props: { id: "same", label: "Same as shipping address" } },
    Indeterminate: { props: { id: "select-all", label: "Select all files", indeterminate: true } },
    "Row select": { props: { id: "row-1", ariaLabel: "Select row" } },
  },
});

defineAsset(RadioGroup, {
  libraries: ["Design System"],
  usageInstructions:
    "Choose exactly one of two to six options that should stay visible; layout=\"card\" for pickers with a description, badge, icon or avatar. Not for long lists (use Select), plans that need a price (use TileGroup), independent booleans (use Checkbox), instant on/off (use Switch), or switching panels (use Tabs).",
  variants: {
    Vertical: {
      props: {
        name: "delivery",
        legend: "Speed",
        defaultValue: "standard",
        options: [
          { value: "standard", label: "Standard" },
          { value: "express", label: "Express" },
          { value: "overnight", label: "Overnight" },
        ],
      },
    },
    Horizontal: {
      props: {
        name: "plan",
        legend: "Billing period",
        orientation: "horizontal",
        defaultValue: "yearly",
        options: [
          { value: "monthly", label: "Monthly" },
          { value: "yearly", label: "Yearly" },
        ],
      },
    },
    Card: {
      props: {
        name: "notify",
        legend: "Notify me about",
        layout: "card",
        defaultValue: "mentions",
        options: [
          { value: "all", label: "Everything", description: "Every run, comment and mention.", icon: "Bell" },
          { value: "mentions", label: "Mentions only", description: "When someone names you.", icon: "MessageCircle" },
          { value: "none", label: "Nothing", description: "Check the inbox yourself.", icon: "Moon" },
        ],
      },
    },
    "With error": {
      props: {
        name: "delivery-error",
        legend: "Speed",
        error: "Pick a delivery speed.",
        options: [
          { value: "standard", label: "Standard" },
          { value: "express", label: "Express" },
        ],
      },
    },
  },
});

defineAsset(Switch, {
  libraries: ["Design System"],
  usageInstructions:
    "Immediate on/off setting that takes effect now (settings rows, notifications, dark mode). Not for values applied on submit, multi-select or agree-to-terms (use Checkbox), one of several options (use RadioGroup), or submit actions (use Button). Give label or ariaLabel.",
  variants: {
    "Labeled on": { props: { label: "Deployment alerts", defaultChecked: true } },
    "Labeled off": { props: { label: "A payment comes in" } },
    "Small unlabeled": { props: { size: "sm", ariaLabel: "Sync Slack", defaultChecked: true } },
    Disabled: { props: { label: "Unread only", disabled: true } },
  },
});

defineAsset(Slider, {
  libraries: ["Design System"],
  usageInstructions:
    "Pick a number on a continuous scale, or a min–max range with a two-value array (volume, opacity, price filters). Controlled: pass value and onValueChange; name it with aria-label or a Field label. Not for discrete short lists (use RadioGroup or Select), on/off (use Switch), or task completion (use Progress). Never a native range input or a RangeSlider/VerticalSlider cousin.",
  variants: {
    Single: { props: { "aria-label": "Volume", value: 33 } },
    Range: { props: { "aria-label": "Price range", value: [25, 75] } },
    Disabled: { props: { "aria-label": "Volume", value: 50, disabled: true } },
  },
});

defineAsset(SegmentedControl, {
  libraries: ["Design System"],
  usageInstructions:
    "Choose one of two to five short, mutually exclusive options in a compact joined track (billing period, density, view), with or without icons. ariaLabel is required. Not for switching panels of content (use Tabs), options that need a description or price (use TileGroup), long lists (use Select), or independent booleans (use Checkbox).",
  variants: {
    Billing: {
      props: {
        ariaLabel: "Billing",
        defaultValue: "year",
        items: [
          { value: "month", label: "Monthly" },
          { value: "year", label: "Yearly" },
        ],
      },
    },
    "Small with icons": {
      props: {
        ariaLabel: "Appearance",
        size: "sm",
        defaultValue: "light",
        items: [
          { value: "light", label: "Light", icon: "Sun" },
          { value: "dark", label: "Dark", icon: "Moon" },
        ],
      },
    },
    "Full width": {
      props: {
        ariaLabel: "Queue filter",
        fullWidth: true,
        defaultValue: "open",
        items: [
          { value: "open", label: "Open" },
          { value: "mine", label: "Mine" },
          { value: "done", label: "Done" },
        ],
      },
    },
  },
});
