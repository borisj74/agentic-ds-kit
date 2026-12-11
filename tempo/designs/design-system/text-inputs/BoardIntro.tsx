import type { CSSProperties, ReactNode } from "react";
import { Input } from "../../../../packages/kit/ui/Input";
import { Field } from "../../../../packages/kit/ui/Field";
import { CurrencyInput } from "../../../../packages/kit/ui/CurrencyInput";
import { TagInput } from "../../../../packages/kit/ui/TagInput";
import { InputOTP } from "../../../../packages/kit/ui/InputOTP";
import { Code, PageFrame, overlineStyle } from "./Chrome";

const lede: CSSProperties = {
  margin: 0,
  color: "var(--text-fg-muted)",
  fontSize: "var(--type-size-body-sm)",
  lineHeight: "var(--type-line-body-sm)",
};

function Stat({ label, value, detail }: { label: string; value: string; detail: ReactNode }) {
  return (
    <div style={{ padding: "var(--space-4)", borderRadius: "var(--radius-lg)", border: "1px solid var(--border-divider)" }}>
      <div style={{ ...overlineStyle, color: "var(--text-fg-subtle)", paddingBottom: "var(--space-2)" }}>{label}</div>
      <div style={{ fontFamily: "var(--font-heading)", fontSize: "var(--type-size-heading-3)", fontWeight: 600 }}>{value}</div>
      <div style={{ paddingTop: "var(--space-1)", fontSize: "var(--type-size-caption)", color: "var(--text-fg-muted)" }}>{detail}</div>
    </div>
  );
}

export function BoardIntro() {
  return (
    <PageFrame>
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-6)", maxWidth: 760 }}>
        <div style={{ ...overlineStyle, color: "var(--text-fg-subtle)" }}>Components</div>
        <h1
          style={{
            margin: 0,
            fontFamily: "var(--font-heading)",
            fontSize: "var(--type-size-heading-1)",
            lineHeight: "var(--type-line-heading-1)",
            fontWeight: 600,
          }}
        >
          Text inputs &amp; fields
        </h1>
        <p style={lede}>
          Everything a person types into: single-line <Code>Input</Code>, multi-line <Code>Textarea</Code>, locale-aware{" "}
          <Code>NumberInput</Code> and <Code>CurrencyInput</Code>, the slotted <Code>InputOTP</Code>, free-form{" "}
          <Code>TagInput</Code> and <Code>FileUpload</Code>. Two wrappers carry the words around them: <Code>Field</Code>{" "}
          (one label, hint, error or success) and <Code>FieldSet</Code> (a legend for a group — the kit&apos;s form group).
        </p>
        <p style={lede}>
          The design intent, straight from the contracts: controls never bake in their own label. <Code>Field</Code> owns the
          label, hint, help and message, and passes <Code>describedBy</Code>, <Code>error</Code> and{" "}
          <Code>aria-required</Code> down to the control it wraps. Every control shares one 32 / 36 / 40 frame (
          <Code>sm</Code> / <Code>md</Code> / <Code>lg</Code>) with Button and Select, and adornments are props — icons, prefix
          text, a joined Button or Select — never hand-placed siblings.
        </p>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "var(--space-5)",
            padding: "var(--space-6)",
            borderRadius: "var(--radius-lg)",
            border: "1px solid var(--border-divider)",
            background: "var(--bg-canvas)",
            marginTop: "var(--space-2)",
          }}
        >
          <Field label="Work email" htmlFor="intro-email" hint="We'll send receipts to this address.">
            <Input id="intro-email" type="email" iconStart="Mail" placeholder="ada@example.com" />
          </Field>
          <Field label="Spend cap" htmlFor="intro-spend">
            <CurrencyInput id="intro-spend" currency="USD" min={0} defaultValue={1280} />
          </Field>
          <Field label="Keywords" htmlFor="intro-tags">
            <TagInput id="intro-tags" defaultValue={["billing", "priority"]} />
          </Field>
          <Field label="Verification code" htmlFor="intro-otp" error="That code has expired. Request a new one.">
            <InputOTP id="intro-otp" defaultValue="482" />
          </Field>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "var(--space-3)", paddingTop: "var(--space-4)" }}>
          <Stat label="Members" value="9" detail="7 controls · Field · FieldSet" />
          <Stat label="Sizes" value="3" detail="sm 32 · md 36 · lg 40" />
          <Stat label="Field call sites" value="353" detail="<Field> in app/ + packages/kit" />
          <Stat label="Input call sites" value="150" detail="<Input> in app/ + packages/kit" />
        </div>
        <p style={{ ...lede, fontSize: "var(--type-size-caption)" }}>
          Counts are JSX occurrences outside each component&apos;s own folder and tests. Field (353) and Input (150) carry the
          family; FieldSet 35, Textarea 38, InputOTP 23, NumberInput 16, CurrencyInput 16, TagInput 13, FileUpload 12 — most of
          the smaller members live in docs pages plus a handful of kit patterns (TaskBrief, SignInPattern, SettingsFormPattern).
        </p>
      </div>
    </PageFrame>
  );
}
