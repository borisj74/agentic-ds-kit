import { Canvas, Storyboard } from "tempo-sdk/canvas";
import { defineAsset } from "tempo-sdk/assets";
import { Input } from "../../../../packages/kit/ui/Input";
import { Textarea } from "../../../../packages/kit/ui/Textarea";
import { NumberInput } from "../../../../packages/kit/ui/NumberInput";
import { CurrencyInput } from "../../../../packages/kit/ui/CurrencyInput";
import { InputOTP } from "../../../../packages/kit/ui/InputOTP";
import { TagInput } from "../../../../packages/kit/ui/TagInput";
import { Field } from "../../../../packages/kit/ui/Field";
import { FieldSet } from "../../../../packages/kit/ui/FieldSet";
import { FileUpload } from "../../../../packages/kit/ui/FileUpload";
import { BoardIntro } from "./BoardIntro";
import { BoardSizes } from "./BoardSizes";
import { BoardStates } from "./BoardStates";
import { BoardAdornments } from "./BoardAdornments";
import { BoardNumeric } from "./BoardNumeric";
import { BoardOTP } from "./BoardOTP";
import { BoardTags } from "./BoardTags";
import { BoardFieldSet } from "./BoardFieldSet";
import { BoardFileUpload } from "./BoardFileUpload";
import { BoardDesignSystemDebt } from "./BoardDesignSystemDebt";

export default function TextInputsCanvas() {
  return (
    <Canvas name="Text Inputs">
      <Storyboard id="TextInputsIntro" name="Text Inputs — Intro" component={BoardIntro} layout={{ x: 0, y: 0 }} />
      <Storyboard id="TextInputsSizes" name="Text Inputs — Sizes" component={BoardSizes} layout={{ x: 1100, y: 0 }} />
      <Storyboard id="TextInputsStates" name="Text Inputs — States & Field messages" component={BoardStates} layout={{ x: 2200, y: 0 }} />
      <Storyboard id="TextInputsAdornments" name="Text Inputs — Adornments" component={BoardAdornments} layout={{ x: 3300, y: 0 }} />
      <Storyboard id="TextInputsNumeric" name="Text Inputs — Number & Currency" component={BoardNumeric} layout={{ x: 4400, y: 0 }} />
      <Storyboard id="TextInputsOTP" name="Text Inputs — One-time codes" component={BoardOTP} layout={{ x: 5500, y: 0 }} />
      <Storyboard id="TextInputsTags" name="Text Inputs — Tags" component={BoardTags} layout={{ x: 6600, y: 0 }} />
      <Storyboard id="TextInputsFieldSet" name="Text Inputs — FieldSet grouping" component={BoardFieldSet} layout={{ x: 7700, y: 0 }} />
      <Storyboard id="TextInputsFileUpload" name="Text Inputs — File upload" component={BoardFileUpload} layout={{ x: 8900, y: 0 }} />
      <Storyboard
        id="TextInputsDesignSystemDebt"
        name="Text Inputs — Design System Debt"
        component={BoardDesignSystemDebt}
        layout={{ x: 10000, y: 0 }}
      />
    </Canvas>
  );
}

/** FileUpload is presentational and needs a picker callback; asset examples pass a no-op. */
const noopFiles = (_files: File[]) => {};

defineAsset(Input, {
  libraries: ["Design System"],
  usageInstructions:
    "Single-line text entry — names, emails, search, short values — wrapped in Field for its label, hint and error. Icons, prefix/suffix text, a joined Button (action, e.g. copy or Apply) and a joined Select (affix, e.g. phone country code) are props, never siblings; passwordToggle for passwords. Not for one-time codes (InputOTP), multi-line text (Textarea), fixed options (Select / RadioGroup), money (CurrencyInput) or numbers (NumberInput); never the form's submit button.",
  variants: {
    "Search with icon": {
      props: { id: "agents-search", type: "search", iconStart: "Search", placeholder: "Search agents", ariaLabel: "Search agents" },
    },
    "Email in Field": {
      render: () => (
        <Field label="Email" htmlFor="account-email" hint="We'll send receipts to this address.">
          <Input id="account-email" type="email" iconStart="Mail" placeholder="ada@example.com" />
        </Field>
      ),
    },
    "Copy link": {
      props: { id: "invite-link", action: "copy", defaultValue: "https://acme.app/invite/7f3a9c", ariaLabel: "Invite link" },
    },
    "Password with toggle": {
      render: () => (
        <Field label="Password" htmlFor="account-password">
          <Input id="account-password" type="password" passwordToggle placeholder="Password" />
        </Field>
      ),
    },
  },
});

defineAsset(Textarea, {
  libraries: ["Design System"],
  usageInstructions:
    "Multi-line text for notes, descriptions and goals, wrapped in Field for label, hint and error. Not for single-line values (Input), one-time codes (InputOTP) or rich text / markdown editing; it has no icon or prefix slots.",
  variants: {
    "Goal in Field": {
      render: () => (
        <Field label="Goal" htmlFor="task-goal" hint="One sentence on what the agent should do.">
          <Textarea id="task-goal" rows={3} placeholder="Reconcile last month's invoices" />
        </Field>
      ),
    },
    "Note sm": { props: { id: "row-note", size: "sm", rows: 2, placeholder: "Notes" } },
    Disabled: { props: { id: "locked-note", disabled: true, defaultValue: "Reconcile last month's invoices." } },
  },
});

defineAsset(NumberInput, {
  libraries: ["Design System"],
  usageInstructions:
    "A quantity, percentage or count typed or stepped in the person's locale (role=spinbutton, arrow keys, min/max clamp on blur). Not for money (CurrencyInput), rough amounts on a track (Slider) or free text (Input); use it instead of input type=number when formatting matters.",
  variants: {
    Quantity: { props: { id: "quantity", min: 1, max: 99, step: 1, defaultValue: 12, ariaLabel: "Quantity" } },
    "Max steps in Field": {
      render: () => (
        <Field label="Max steps" htmlFor="max-steps">
          <NumberInput id="max-steps" min={1} placeholder="No limit" />
        </Field>
      ),
    },
    "No steppers": { props: { id: "monthly-tokens", steppers: false, defaultValue: 1250000, ariaLabel: "Monthly tokens" } },
  },
});

defineAsset(CurrencyInput, {
  libraries: ["Design System"],
  usageInstructions:
    "A money amount — price, balance, spend cap — with a currency symbol (ISO 4217, default USD), locale formatting and a 0.01 step. Not for plain numbers (NumberInput); when the person picks the currency, pair a Select beside it rather than an Input affix or a combined control.",
  variants: {
    "Spend cap in Field": {
      render: () => (
        <Field label="Spend cap" htmlFor="spend-cap">
          <CurrencyInput id="spend-cap" currency="USD" min={0} placeholder="No cap" />
        </Field>
      ),
    },
    "USD amount": { props: { id: "amount-usd", currency: "USD", defaultValue: 1280, ariaLabel: "Amount" } },
    "EUR de-DE": { props: { id: "price-eur", currency: "EUR", locale: "de-DE", defaultValue: 49.9, ariaLabel: "Price" } },
  },
});

defineAsset(InputOTP, {
  libraries: ["Design System"],
  usageInstructions:
    "Email/SMS verification codes, PINs and 2FA codes drawn as slots over one native input, so paste and one-time-code autocomplete work. Needs Field or ariaLabel. Not for normal text (Input), multi-line text (Textarea) or choices; never build it from a row of Inputs.",
  variants: {
    "6-digit code": { props: { id: "verify-code", ariaLabel: "Verification code" } },
    "Code in Field": {
      render: () => (
        <Field label="Verification code" htmlFor="signin-code" hint="We sent a 6-digit code to your email.">
          <InputOTP id="signin-code" name="code" groups={[3, 3]} />
        </Field>
      ),
    },
    "4-digit PIN": { props: { id: "pin", length: 4, ariaLabel: "PIN" } },
    "Alphanumeric recovery": {
      props: { id: "recovery-code", length: 8, groups: [4, 4], pattern: "alphanumeric", ariaLabel: "Recovery code" },
    },
  },
});

defineAsset(TagInput, {
  libraries: ["Design System"],
  usageInstructions:
    "Free-form tags the person types — keywords, labels — added with Enter or a delimiter, with optional suggestions and an optional maxTags count. Not for choosing from a fixed option list (MultiSelect) or a single value from a list (Combobox / Select); tags are kit Tag, never a local chip.",
  variants: {
    "Keywords in Field": {
      render: () => (
        <Field label="Keywords" htmlFor="keywords">
          <TagInput id="keywords" defaultValue={["billing", "priority"]} />
        </Field>
      ),
    },
    "With limit": { props: { id: "labels", maxTags: 5, defaultValue: ["urgent", "vip", "renewal"], ariaLabel: "Labels" } },
    "With suggestions": {
      props: { id: "teams", suggestions: ["Finance", "Support", "Sales", "Engineering"], ariaLabel: "Teams" },
    },
  },
});

defineAsset(Field, {
  libraries: ["Design System"],
  usageInstructions:
    "Wraps ONE control with its label, optional hint, help popover and an error or success message, and passes describedBy / error / aria-required to the child. Use for any labeled Input, Textarea, Select, DatePicker or Switch. Not for a group with a legend (FieldSet), RadioGroup (own legend), a Checkbox with no hint/error, Buttons or layout; never invent FieldLabel / FormItem / FormMessage, and no asterisks — use required and optional.",
  variants: {
    "Email with hint": {
      render: () => (
        <Field label="Email" htmlFor="field-email" hint="We'll send receipts to this address.">
          <Input id="field-email" type="email" placeholder="ada@example.com" />
        </Field>
      ),
    },
    "With error": {
      render: () => (
        <Field label="Postcode" htmlFor="field-postcode" error="Enter a postcode with 5 digits.">
          <Input id="field-postcode" defaultValue="123" />
        </Field>
      ),
    },
    Optional: {
      render: () => (
        <Field label="VAT number" htmlFor="field-vat" hint="Printed on invoices when set" optional>
          <Input id="field-vat" placeholder="GB123456789" />
        </Field>
      ),
    },
    "Label at start": {
      render: () => (
        <Field label="Display name" htmlFor="field-name" labelPosition="start">
          <Input id="field-name" defaultValue="Ada Lovelace" />
        </Field>
      ),
    },
  },
});

defineAsset(FieldSet, {
  libraries: ["Design System"],
  usageInstructions:
    "The kit's form group: related Fields (or Checkbox / Switch / RadioGroup) under a shared legend and optional description; layout=\"side\" for the groups of a wide settings form. Not for a single labeled control (Field) or a page title (PageHeader / Card title); never invent Form, FieldGroup or FieldLegend, and only nest when the inner group is truly nested.",
  variants: {
    "Billing address": {
      render: () => (
        <FieldSet legend="Billing address" description="Used on invoices and receipts.">
          <Field label="Street" htmlFor="billing-street">
            <Input id="billing-street" />
          </Field>
          <Field label="City" htmlFor="billing-city">
            <Input id="billing-city" />
          </Field>
        </FieldSet>
      ),
    },
    "Side layout": {
      render: () => (
        <FieldSet layout="side" legend="Limits" description="Optional. The agent stops when it reaches one.">
          <Field label="Spend cap" htmlFor="limits-spend">
            <CurrencyInput id="limits-spend" min={0} placeholder="No cap" />
          </Field>
          <Field label="Max steps" htmlFor="limits-steps">
            <NumberInput id="limits-steps" min={1} placeholder="No limit" />
          </Field>
        </FieldSet>
      ),
    },
  },
});

defineAsset(FileUpload, {
  libraries: ["Design System"],
  usageInstructions:
    "Attaching files to a form, message or record: a Choose files Button in a dashed drop zone (or compact Button row) plus file rows with uploading / done / error states. Presentational — the app does the request and passes files back. Not for a single overall progress (Progress), avatar or image cropping, or picking a value (Select); never a raw input type=file or a local Dropzone / FileRow.",
  variants: {
    Zone: { props: { id: "attachments", maxSizeLabel: "PDF or PNG, max 10 MB, up to 5 files", onFilesSelected: noopFiles } },
    Compact: { props: { id: "receipt", variant: "compact", maxSizeLabel: "PDF, max 10 MB", onFilesSelected: noopFiles } },
    Uploading: {
      props: {
        id: "invoice-upload",
        maxSizeLabel: "PDF, max 10 MB",
        onFilesSelected: noopFiles,
        files: [{ id: "a", name: "invoice-q3.pdf", size: 1240000, progress: 64, status: "uploading" }],
      },
    },
  },
});
