import { InputOTP } from "../../../../packages/kit/ui/InputOTP";
import { Field } from "../../../../packages/kit/ui/Field";
import { Code, Demo, PageFrame, PageTitle, Row } from "./Chrome";

export function BoardOTP() {
  return (
    <PageFrame>
      <PageTitle
        title="One-time codes"
        description={
          <>
            <Code>InputOTP</Code> is one native input drawn as slots, so paste, <Code>autoComplete=&quot;one-time-code&quot;</Code>{" "}
            and form submit all work. Never a row of Inputs, and never the <Code>input-otp</Code> package.
          </>
        }
      />

      <Row name="Length & groups" description="length defaults to 6, grouped [3, 3]. groups must sum to length; a separator sits between groups only.">
        <Demo label="6 · [3,3]">
          <InputOTP id="otp-six" ariaLabel="Verification code" />
        </Demo>
        <Demo label="4">
          <InputOTP id="otp-four" length={4} defaultValue="12" ariaLabel="PIN" />
        </Demo>
        <Demo label="8 · [4,4]">
          <InputOTP id="otp-eight" length={8} groups={[4, 4]} pattern="alphanumeric" defaultValue="A7K2" ariaLabel="Recovery code" />
        </Demo>
      </Row>

      <Row name="Pattern" description="digits (default) strips non-digits and opens the numeric keypad; alphanumeric upper-cases letters.">
        <Demo label="digits">
          <InputOTP id="otp-digits" defaultValue="482913" ariaLabel="Verification code" />
        </Demo>
        <Demo label="alphanumeric">
          <InputOTP id="otp-alnum" pattern="alphanumeric" defaultValue="K9X" ariaLabel="Backup code" />
        </Demo>
      </Row>

      <Row name="States" description="Wrap in Field for the label, hint and error. disabled while the code is checked.">
        <Demo label="in Field" align="start">
          <Field label="Verification code" htmlFor="otp-field" hint="We sent a 6-digit code to ada@example.com.">
            <InputOTP id="otp-field" groups={[3, 3]} defaultValue="48" />
          </Field>
        </Demo>
        <Demo label="error" align="start">
          <Field label="Verification code" htmlFor="otp-error" error="That code has expired. Request a new one.">
            <InputOTP id="otp-error" defaultValue="482913" />
          </Field>
        </Demo>
        <Demo label="disabled">
          <InputOTP id="otp-disabled" disabled defaultValue="482913" ariaLabel="Verification code" />
        </Demo>
      </Row>
    </PageFrame>
  );
}
