import { Avatar, Button, Card, Divider, Field, Input, InputOTP } from "agentic-ds-kit";

export function SignIn() {
  return (
    <Card>
      <Avatar name="Mila Novak" />
      <Button>Continue as Mila</Button>
      <Divider />
      <Field label="Email">
        <Input />
      </Field>
      <Field label="Code">
        <InputOTP />
      </Field>
      <Button type="submit" appearance="outline" mode="neutral">Sign in</Button>
    </Card>
  );
}
