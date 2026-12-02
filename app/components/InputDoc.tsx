"use client";

import { useState } from "react";
import { Field } from "agentic-ds-kit";
import { Input } from "agentic-ds-kit";
import { RealisticFields, realisticFieldsCode } from "./RealisticFields";
import { CodeBlock } from "./CodeBlock";
import styles from "./ComponentDoc.module.css";
import shortcut from "./RealisticFields.module.css";
import { DocTabList } from "./DocTabList";
import { DocNotes } from "./DocNotes";

const COUNTRY_CODES = [
  { value: "+1", label: "US +1" },
  { value: "+44", label: "UK +44" },
  { value: "+49", label: "DE +49" },
];


export function InputDoc() {
  const [tab, setTab] = useState<"preview" | "variants">("preview");

  return (
    <div>
      <header className={styles.hero}>
        <h2 className={styles.heroTitle}>Input</h2>
        <p className={styles.lede}>
          Single-line text in lg, md, and sm. Field label sits on top or start (left). start and
          iconStart are prefix slots inside the control. action and affix join a kit Button or Select to
          the edge. No InputGroup cousin.
        </p>
      </header>

      <section className={styles.master} aria-labelledby="input-master">
        <div className={styles.masterHeader}>
          <h2 id="input-master" className={styles.masterTitle}>
            Master
          </h2>
          <p className={styles.masterSummary}>
            Email with an icon and hint, a password error, and search with a shortcut chip. Medium size, label on top. Variants shows a start label, slots, actions and the large size.
          </p>
          <DocTabList value={tab} onChange={(id) => setTab(id as "preview" | "variants")} />
        </div>

        {tab === "preview" ? (
          <div role="tabpanel" aria-label="Preview">
            <div className={styles.layout}>
              <div className={styles.canvas}>
                <RealisticFields idPrefix="input-master" size="md" labelPosition="top" />
              </div>
            </div>
            <DocNotes>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Wrap with Field. labelPosition top or start (left). start and iconStart are prefix
                  slots inside the control, not the Field label.
                </p>
              </div>
              <CodeBlock code={realisticFieldsCode("md", "top", false)} />
            </DocNotes>
          </div>
        ) : (
          <div className={styles.variants} role="tabpanel" aria-label="Variants">
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Email</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewFill} style={{ maxWidth: "22rem" }}>
                  <Field label="Email" htmlFor="input-email" hint="We'll send receipts to this address.">
                    <Input id="input-email" type="email" iconStart="Mail" placeholder="ada@example.com" />
                  </Field>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>iconStart names the field. hint sits under the control.</p>
              </div>
              <CodeBlock
                code={'<Field label="Email" htmlFor="email" hint="We\'ll send receipts to this address."><Input id="email" type="email" iconStart="Mail" placeholder="ada@example.com" /></Field>'}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Password</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewFill} style={{ maxWidth: "22rem" }}>
                  <Field label="Password" htmlFor="input-password" error="Use at least 8 characters.">
                    <Input id="input-password" type="password" defaultValue="short" />
                  </Field>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>error on Field is the message and the control border.</p>
              </div>
              <CodeBlock
                code={'<Field label="Password" htmlFor="password" error="Use at least 8 characters."><Input id="password" type="password" defaultValue="short" /></Field>'}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Label start</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewRow} style={{ width: "28rem" }}>
                  <Field
                    label="Email"
                    htmlFor="input-label-start"
                    labelPosition="start"
                    hint="We'll send receipts to this address."
                  >
                    <Input id="input-label-start" type="email" iconStart="Mail" placeholder="ada@example.com" />
                  </Field>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  labelPosition=start puts the Field label on the left. Hint and error stay under the
                  control.
                </p>
              </div>
              <CodeBlock
                code={'<Field label="Email" htmlFor="email" labelPosition="start" hint="We\'ll send receipts to this address."><Input id="email" type="email" iconStart="Mail" placeholder="ada@example.com" /></Field>'}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Start</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewRow} style={{ width: "20rem" }}>
                  <Field label="Website" htmlFor="input-start">
                    <Input id="input-start" start="https://" placeholder="example.com" />
                  </Field>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  start sits inside the field on the left. It is prefix text, not a label.
                </p>
              </div>
              <CodeBlock
                code={'<Field label="Website" htmlFor="website"><Input id="website" start="https://" placeholder="example.com" /></Field>'}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>iconStart</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewRow} style={{ width: "20rem" }}>
                  <Field label="Search" htmlFor="input-icon">
                    <Input
                      id="input-icon"
                      type="search"
                      className={shortcut.shortcut}
                      iconStart="Search"
                      end="⌘K"
                      placeholder="Invoices, customers, tasks"
                    />
                  </Field>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  iconStart is the magnifying glass. end is the decorative ⌘K chip, not a keybinding.
                </p>
              </div>
              <CodeBlock
                code={'<Field label="Search" htmlFor="search"><Input id="search" type="search" iconStart="Search" end="⌘K" placeholder="Invoices, customers, tasks" /></Field>'}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>End</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewRow} style={{ width: "20rem" }}>
                  <Field label="Amount" htmlFor="input-end">
                    <Input id="input-end" start="$" end="USD" placeholder="0.00" />
                  </Field>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>end is the matching right slot. Same rule as start.</p>
              </div>
              <CodeBlock
                code={'<Field label="Amount" htmlFor="amount"><Input id="amount" start="$" end="USD" placeholder="0.00" /></Field>'}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Copy action</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewFill} style={{ maxWidth: "26rem" }}>
                  <Field label="Invite link" htmlFor="input-copy" hint="Anyone with the link can join Northwind Studio.">
                    <Input id="input-copy" readOnly defaultValue="https://nistha.app/join/7f3k" action="copy" />
                  </Field>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  action=&quot;copy&quot; joins a kit Button to the end edge. It copies the value and says Copied.
                  Pass {"{ label, onClick }"} for your own action, like Apply.
                </p>
              </div>
              <CodeBlock
                code={'<Field label="Invite link" htmlFor="invite" hint="Anyone with the link can join Northwind Studio."><Input id="invite" readOnly defaultValue="https://nistha.app/join/7f3k" action="copy" /></Field>'}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Country code</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewFill} style={{ maxWidth: "22rem" }}>
                  <Field label="Phone" htmlFor="input-phone" hint="We text a code to this number.">
                    <Input
                      id="input-phone"
                      inputMode="tel"
                      autoComplete="tel-national"
                      placeholder="555 010 2030"
                      affix={{ side: "start", ariaLabel: "Country code", options: COUNTRY_CODES, defaultValue: "+1" }}
                    />
                  </Field>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  affix joins a kit Select to one side, named by its own ariaLabel. For phone and country
                  codes. Money uses CurrencyInput beside a Select.
                </p>
              </div>
              <CodeBlock
                code={'<Field label="Phone" htmlFor="phone" hint="We text a code to this number."><Input id="phone" inputMode="tel" placeholder="555 010 2030" affix={{ side: "start", ariaLabel: "Country code", defaultValue: "+1", options: [{ value: "+1", label: "US +1" }, { value: "+44", label: "UK +44" }, { value: "+49", label: "DE +49" }] }} /></Field>'}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Show password</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewFill} style={{ maxWidth: "22rem" }}>
                  <Field label="Password" htmlFor="input-password-toggle" hint="At least 12 characters.">
                    <Input id="input-password-toggle" type="password" autoComplete="new-password" passwordToggle />
                  </Field>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  passwordToggle adds an eye button inside the field. It is named Show password and uses
                  aria-pressed. A click keeps the caret in the field.
                </p>
              </div>
              <CodeBlock
                code={'<Field label="Password" htmlFor="password" hint="At least 12 characters."><Input id="password" type="password" passwordToggle /></Field>'}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Sizes</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewStack}>
                  <Field label="Name (large)" htmlFor="input-lg">
                    <Input id="input-lg" size="lg" placeholder="Boris Jovanovic" />
                  </Field>
                  <Field label="Name (medium)" htmlFor="input-md">
                    <Input id="input-md" size="md" placeholder="Boris Jovanovic" />
                  </Field>
                  <Field label="Name (small)" htmlFor="input-sm">
                    <Input id="input-sm" size="sm" placeholder="Boris Jovanovic" />
                  </Field>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Default is md. Use lg for a short form that leads the page, and sm in dense toolbars
                  or table rows beside other sm controls.
                </p>
              </div>
              <CodeBlock
                code={'<Field label="Name (large)" htmlFor="input-lg"><Input id="input-lg" size="lg" placeholder="Boris Jovanovic" /></Field>\n<Field label="Name (medium)" htmlFor="input-md"><Input id="input-md" size="md" placeholder="Boris Jovanovic" /></Field>\n<Field label="Name (small)" htmlFor="input-sm"><Input id="input-sm" size="sm" placeholder="Boris Jovanovic" /></Field>'}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Hover and focus</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewStack}>
                  <Field label="Company (hover)" htmlFor="input-demo-hover">
                    <Input id="input-demo-hover" demo="hover" placeholder="Northwind Studio" />
                  </Field>
                  <Field label="Company (focus)" htmlFor="input-demo-focus">
                    <Input id="input-demo-focus" demo="focus" placeholder="Northwind Studio" />
                  </Field>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  demo pins the hover or focus look so docs and reviews can show it. Leave it off in
                  real screens; the browser sets these states.
                </p>
              </div>
              <CodeBlock
                code={'<Field label="Company (hover)" htmlFor="input-demo-hover"><Input id="input-demo-hover" demo="hover" placeholder="Northwind Studio" /></Field>\n<Field label="Company (focus)" htmlFor="input-demo-focus"><Input id="input-demo-focus" demo="focus" placeholder="Northwind Studio" /></Field>'}
              />
            </section>
          </div>
        )}
      </section>
    </div>
  );
}
