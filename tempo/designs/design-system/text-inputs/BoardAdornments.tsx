import { Input } from "../../../../packages/kit/ui/Input";
import { Field } from "../../../../packages/kit/ui/Field";
import { Code, Demo, PageFrame, PageTitle, Row, Slot } from "./Chrome";

const COUNTRY_CODES = [
  { value: "+1", label: "US +1" },
  { value: "+44", label: "UK +44" },
  { value: "+49", label: "DE +49" },
];

const noop = () => {};

export function BoardAdornments() {
  return (
    <PageFrame>
      <PageTitle
        title="Adornments"
        description={
          <>
            Everything that decorates an Input is a prop, never a sibling: <Code>iconStart</Code>/<Code>iconEnd</Code> take a
            Lucide name, <Code>start</Code>/<Code>end</Code> take prefix and suffix text, <Code>action</Code> joins a kit Button
            and <Code>affix</Code> joins a kit Select. None of them is the accessible name — that stays on the Field label.
          </>
        }
      />

      <Row name="Icons" description="Lucide names render at the size's icon step (14 / 16 / 18) with the kit stroke.">
        <Demo label="iconStart">
          <Slot>
            <Input id="adorn-icon-start" type="search" iconStart="Search" placeholder="Search memories" ariaLabel="Search memories" />
          </Slot>
        </Demo>
        <Demo label="iconEnd">
          <Slot>
            <Input id="adorn-icon-end" type="email" iconStart="Mail" iconEnd="CircleCheck" defaultValue="ada@example.com" ariaLabel="Email" />
          </Slot>
        </Demo>
      </Row>

      <Row name="Prefix & suffix" description="start and end are short text inside the frame — a URL root, a unit. Not a label.">
        <Demo label="start">
          <Slot>
            <Input id="adorn-start" start="https://" placeholder="example.com" ariaLabel="Website" />
          </Slot>
        </Demo>
        <Demo label="end">
          <Slot>
            <Input id="adorn-end" end="@acme.com" placeholder="ada" ariaLabel="Email handle" />
          </Slot>
        </Demo>
      </Row>

      <Row
        name="Joined action"
        description={
          <>
            <Code>action=&quot;copy&quot;</Code> copies the value and flips to “Copied”. Or pass a label + onClick for one short
            field-level action like Apply. Never the form&apos;s submit.
          </>
        }
      >
        <Demo label="copy">
          <Slot width={420}>
            <Input id="adorn-copy" action="copy" defaultValue="https://acme.app/invite/7f3a9c" ariaLabel="Invite link" />
          </Slot>
        </Demo>
        <Demo label="custom">
          <Slot width={420}>
            <Field label="Promo code" htmlFor="adorn-apply">
              <Input id="adorn-apply" placeholder="SPRING24" action={{ label: "Apply", onClick: noop }} />
            </Field>
          </Slot>
        </Demo>
      </Row>

      <Row name="Joined select" description="affix joins a kit Select on one side, named by its own ariaLabel — a phone country code. Not for currency.">
        <Demo label="affix start" align="start">
          <Slot width={420}>
            <Field label="Phone" htmlFor="adorn-phone" hint="We text a code to this number.">
              <Input
                id="adorn-phone"
                inputMode="tel"
                placeholder="555 010 2030"
                affix={{ side: "start", ariaLabel: "Country code", options: COUNTRY_CODES, defaultValue: "+1" }}
              />
            </Field>
          </Slot>
        </Demo>
      </Row>

      <Row name="Password" description="type=password + passwordToggle adds the eye button; it takes the end icon slot.">
        <Demo label="toggle" align="start">
          <Slot width={320}>
            <Field label="Password" htmlFor="adorn-password">
              <Input id="adorn-password" type="password" passwordToggle defaultValue="correct horse" />
            </Field>
          </Slot>
        </Demo>
      </Row>
    </PageFrame>
  );
}
