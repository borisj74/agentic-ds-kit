// Optional controls for existing components whose source should stay untouched.
// New components always keep defineControls in their own file.
// For existing components, honor the user/repo preference; fully integrated apps
// prefer component files. Non-dev work can use this file; ask developers if unsure.
// Both locations work across canvases without asset registration.
// Import app components here, and import defineControls from "tempo-sdk/assets".
// Keep one declaration per component; move existing declarations rather than copying them.
// Tempo discovers this file automatically. Do not import it into app or canvas entry points.
import { defineControls } from "tempo-sdk/assets";
import { Button } from "../packages/kit/ui/Button";
import { IconButton } from "../packages/kit/ui/IconButton";
import { ButtonGroup } from "../packages/kit/ui/ButtonGroup";
import { SplitButton } from "../packages/kit/ui/SplitButton";
import { Link } from "../packages/kit/ui/Link";
import { Checkbox } from "../packages/kit/ui/Checkbox";
import { RadioGroup } from "../packages/kit/ui/RadioGroup";
import { Switch } from "../packages/kit/ui/Switch";
import { Slider } from "../packages/kit/ui/Slider";
import { SegmentedControl } from "../packages/kit/ui/SegmentedControl";
import { Input } from "../packages/kit/ui/Input";
import { Textarea } from "../packages/kit/ui/Textarea";
import { NumberInput } from "../packages/kit/ui/NumberInput";
import { CurrencyInput } from "../packages/kit/ui/CurrencyInput";
import { InputOTP } from "../packages/kit/ui/InputOTP";
import { TagInput } from "../packages/kit/ui/TagInput";
import { Field } from "../packages/kit/ui/Field";
import { FieldSet } from "../packages/kit/ui/FieldSet";
import { FileUpload } from "../packages/kit/ui/FileUpload";

/* Buttons & actions — canvas: designs/design-system/buttons */

defineControls(Button, {
  children: { type: "text" },
  appearance: { type: "select" },
  mode: { type: "select" },
  size: { type: "select" },
  shape: { type: "select" },
  type: { type: "select" },
  iconStart: { type: "text" },
  iconEnd: { type: "text" },
  shortcut: { type: "text" },
  ariaLabel: { type: "text" },
  flat: { type: "boolean" },
  block: { type: "boolean" },
  disabled: { type: "boolean" },
  loading: { type: "boolean" },
  onClick: false,
  onDragStart: false,
  onDragEnd: false,
});

defineControls(IconButton, {
  icon: { type: "text" },
  ariaLabel: { type: "text" },
  appearance: { type: "select" },
  mode: { type: "select" },
  size: { type: "select" },
  shape: { type: "select" },
  flat: { type: "boolean" },
  disabled: { type: "boolean" },
  loading: { type: "boolean" },
  onClick: false,
});

defineControls(ButtonGroup, {
  ariaLabel: { type: "text" },
});

defineControls(SplitButton, {
  children: { type: "text" },
  menuLabel: { type: "text" },
  iconStart: { type: "text" },
  appearance: { type: "select" },
  mode: { type: "select" },
  size: { type: "select" },
  align: { type: "select" },
  type: { type: "select" },
  disabled: { type: "boolean" },
  loading: { type: "boolean" },
  onClick: false,
  onSelect: false,
  onOpenChange: false,
});

defineControls(Link, {
  href: { type: "text" },
  variant: { type: "select" },
  external: { type: "boolean" },
  linkAs: false,
});

/* Selection controls — canvas: designs/design-system/selection-controls */

defineControls(Checkbox, {
  label: { type: "text" },
  ariaLabel: { type: "text" },
  size: { type: "select" },
  defaultChecked: { type: "boolean" },
  indeterminate: { type: "boolean" },
  disabled: { type: "boolean" },
  error: { type: "boolean" },
  checked: false,
  onChange: false,
  describedBy: false,
});

defineControls(RadioGroup, {
  legend: { type: "text" },
  hideLegend: { type: "boolean" },
  options: { type: "object" },
  defaultValue: { type: "text" },
  size: { type: "select" },
  orientation: { type: "select" },
  layout: { type: "select" },
  disabled: { type: "boolean" },
  hint: { type: "text" },
  error: { type: "text" },
  value: false,
  onChange: false,
  describedBy: false,
});

defineControls(Switch, {
  label: { type: "text" },
  ariaLabel: { type: "text" },
  size: { type: "select" },
  defaultChecked: { type: "boolean" },
  disabled: { type: "boolean" },
  checked: false,
  onChange: false,
  describedBy: false,
});

defineControls(Slider, {
  value: { type: "object" },
  min: { type: "number" },
  max: { type: "number" },
  step: { type: "number" },
  orientation: { type: "select" },
  disabled: { type: "boolean" },
  error: { type: "boolean" },
  onValueChange: false,
  labelledBy: false,
  describedBy: false,
});

defineControls(SegmentedControl, {
  ariaLabel: { type: "text" },
  items: { type: "object" },
  defaultValue: { type: "text" },
  size: { type: "select" },
  fullWidth: { type: "boolean" },
  disabled: { type: "boolean" },
  value: false,
  onChange: false,
  describedBy: false,
});

/* Text inputs & fields — canvas: designs/design-system/text-inputs */

defineControls(Input, {
  type: { type: "select" },
  size: { type: "select" },
  placeholder: { type: "text" },
  defaultValue: { type: "text" },
  start: { type: "text" },
  end: { type: "text" },
  iconStart: { type: "text" },
  iconEnd: { type: "text" },
  ariaLabel: { type: "text" },
  disabled: { type: "boolean" },
  error: { type: "boolean" },
  passwordToggle: { type: "boolean" },
  demo: { type: "select" },
  onChange: false,
  describedBy: false,
});

defineControls(Textarea, {
  size: { type: "select" },
  rows: { type: "number" },
  placeholder: { type: "text" },
  defaultValue: { type: "text" },
  disabled: { type: "boolean" },
  error: { type: "boolean" },
  demo: { type: "select" },
  onChange: false,
  describedBy: false,
});

defineControls(NumberInput, {
  size: { type: "select" },
  defaultValue: { type: "number" },
  min: { type: "number" },
  max: { type: "number" },
  step: { type: "number" },
  locale: { type: "text" },
  placeholder: { type: "text" },
  ariaLabel: { type: "text" },
  steppers: { type: "boolean" },
  disabled: { type: "boolean" },
  error: { type: "boolean" },
  onChange: false,
  describedBy: false,
});

defineControls(CurrencyInput, {
  currency: { type: "text" },
  size: { type: "select" },
  defaultValue: { type: "number" },
  min: { type: "number" },
  max: { type: "number" },
  step: { type: "number" },
  locale: { type: "text" },
  placeholder: { type: "text" },
  ariaLabel: { type: "text" },
  steppers: { type: "boolean" },
  disabled: { type: "boolean" },
  error: { type: "boolean" },
  onChange: false,
  describedBy: false,
});

defineControls(InputOTP, {
  length: { type: "number" },
  size: { type: "select" },
  pattern: { type: "select" },
  defaultValue: { type: "text" },
  ariaLabel: { type: "text" },
  disabled: { type: "boolean" },
  error: { type: "boolean" },
  onChange: false,
  onComplete: false,
  describedBy: false,
});

defineControls(TagInput, {
  size: { type: "select" },
  placeholder: { type: "text" },
  maxTags: { type: "number" },
  ariaLabel: { type: "text" },
  disabled: { type: "boolean" },
  error: { type: "boolean" },
  onChange: false,
  describedBy: false,
});

defineControls(Field, {
  label: { type: "text" },
  hint: { type: "text" },
  help: { type: "text" },
  error: { type: "text" },
  success: { type: "text" },
  optional: { type: "boolean" },
  required: { type: "boolean" },
  changed: { type: "boolean" },
  labelPosition: { type: "select" },
});

defineControls(FieldSet, {
  legend: { type: "text" },
  description: { type: "text" },
  layout: { type: "select" },
});

defineControls(FileUpload, {
  variant: { type: "select" },
  accept: { type: "text" },
  multiple: { type: "boolean" },
  maxSizeLabel: { type: "text" },
  disabled: { type: "boolean" },
  error: { type: "boolean" },
  onFilesSelected: false,
  onRemove: false,
  onRetry: false,
  describedBy: false,
});
