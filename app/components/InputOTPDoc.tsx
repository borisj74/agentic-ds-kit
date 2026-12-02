"use client";

import { useState } from "react";
import { Button } from "agentic-ds-kit";
import { Field } from "agentic-ds-kit";
import { InputOTP } from "agentic-ds-kit";
import { CodeBlock } from "./CodeBlock";
import styles from "./ComponentDoc.module.css";
import { DocTabList } from "./DocTabList";
import { DocNotes } from "./DocNotes";

const MASTER_CODE = `<Field label="Verification code" htmlFor="otp">
  <InputOTP
    id="otp"
    size="md"
  />
</Field>`;

export function InputOTPDoc() {
  const [tab, setTab] = useState<"preview" | "variants">("preview");
  const [value, setValue] = useState("");
  const [formValue, setFormValue] = useState("");

  return (
    <div>
      <header className={styles.hero}>
        <h2 className={styles.heroTitle}>InputOTP</h2>
        <p className={styles.lede}>
          One-time code or PIN as separate slots. One native input so paste and autocomplete
          work. Not a row of Inputs.
        </p>
      </header>

      <section className={styles.master} aria-labelledby="inputotp-master">
        <div className={styles.masterHeader}>
          <h2 id="inputotp-master" className={styles.masterTitle}>
            Master
          </h2>
          <p className={styles.masterSummary}>
            Field-wrapped 6-digit code at md with a 3-3 separator. Variants shows other lengths, disabled and error.
          </p>
          <DocTabList value={tab} onChange={(id) => setTab(id as "preview" | "variants")} />
        </div>

        {tab === "preview" ? (
          <div role="tabpanel" aria-label="Preview">
            <div className={styles.layout}>
              <div className={styles.canvas}>
                <div className={styles.previewStack} style={{ maxWidth: "24rem" }}>
                  <Field
                    label="Verification code"
                    htmlFor="otp-master"
                    hint={value ? `Value: ${value}` : "Type or paste a 6-digit code"}
                  >
                    <InputOTP
                      id="otp-master"
                      size="md"
                      value={value}
                      onChange={setValue}
                    />
                  </Field>
                </div>
              </div>
            </div>
            <DocNotes>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Wrap with Field. Default length is 6 with groups [3, 3]. Paste fills the
                  concatenated value. Unlabeled needs ariaLabel.
                </p>
              </div>
              <CodeBlock code={MASTER_CODE} />
            </DocNotes>
          </div>
        ) : (
          <div className={styles.variants} role="tabpanel" aria-label="Variants">
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>4-digit PIN</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewRow}>
                  <Field label="PIN" htmlFor="otp-pin">
                    <InputOTP id="otp-pin" length={4} />
                  </Field>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  length=4 is one group. No separator.
                </p>
              </div>
              <CodeBlock code={'<Field label="PIN" htmlFor="pin"><InputOTP id="pin" length={4} /></Field>'} />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>No separator</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewRow}>
                  <Field label="Verification code" htmlFor="otp-flat">
                    <InputOTP id="otp-flat" groups={[6]} />
                  </Field>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  groups=[6] keeps six slots in one group.
                </p>
              </div>
              <CodeBlock
                code={'<Field label="Verification code" htmlFor="otp"><InputOTP id="otp" groups={[6]} /></Field>'}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Alphanumeric</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewRow}>
                  <Field label="Backup code" htmlFor="otp-alpha">
                    <InputOTP id="otp-alpha" pattern="alphanumeric" />
                  </Field>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Letters and digits. Stored uppercase.
                </p>
              </div>
              <CodeBlock
                code={'<Field label="Backup code" htmlFor="otp"><InputOTP id="otp" pattern="alphanumeric" /></Field>'}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Sizes</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewStack}>
                  <Field label="Code (small)" htmlFor="otp-sm">
                    <InputOTP id="otp-sm" size="sm" length={4} />
                  </Field>
                  <Field label="Code (medium)" htmlFor="otp-md">
                    <InputOTP id="otp-md" size="md" length={4} />
                  </Field>
                  <Field label="Code (large)" htmlFor="otp-lg">
                    <InputOTP id="otp-lg" size="lg" length={4} />
                  </Field>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Default is md. Use sm inside a compact dialog or settings row, and lg when the code is
                  the only thing on the screen.
                </p>
              </div>
              <CodeBlock
                code={'<Field label="Code (small)" htmlFor="otp-sm"><InputOTP id="otp-sm" size="sm" length={4} /></Field>\n<Field label="Code (medium)" htmlFor="otp-md"><InputOTP id="otp-md" size="md" length={4} /></Field>\n<Field label="Code (large)" htmlFor="otp-lg"><InputOTP id="otp-lg" size="lg" length={4} /></Field>'}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Disabled</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewRow}>
                  <Field label="Verification code" htmlFor="otp-disabled">
                    <InputOTP id="otp-disabled" disabled defaultValue="123" />
                  </Field>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Disabled dims the slots and blocks typing.
                </p>
              </div>
              <CodeBlock
                code={'<Field label="Verification code" htmlFor="otp"><InputOTP id="otp" disabled /></Field>'}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Error</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewRow}>
                  <Field label="Verification code" htmlFor="otp-error" error="Code is incorrect">
                    <InputOTP id="otp-error" error defaultValue="000000" />
                  </Field>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  error paints slot borders with status-danger. Pair with Field error text.
                </p>
              </div>
              <CodeBlock
                code={'<Field label="Verification code" htmlFor="otp" error="Code is incorrect"><InputOTP id="otp" error /></Field>'}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Verify</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewStack} style={{ maxWidth: "24rem" }}>
                  <Field
                    label="Verification code"
                    htmlFor="otp-form"
                    hint="We sent a 6-digit code"
                  >
                    <InputOTP id="otp-form" value={formValue} onChange={setFormValue} />
                  </Field>
                  <Button appearance="solid" mode="primary" disabled={formValue.length !== 6}>
                    Verify
                  </Button>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Compose Field, InputOTP, and Button. Enable Verify when the code is complete.
                </p>
              </div>
              <CodeBlock
                code={'<Field label="Verification code" htmlFor="otp"><InputOTP id="otp" /></Field>\n<Button appearance="solid" mode="primary">Verify</Button>'}
              />
            </section>
          </div>
        )}
      </section>
    </div>
  );
}
