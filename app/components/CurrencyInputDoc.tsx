"use client";

import { useState } from "react";
import { CurrencyInput, Field } from "agentic-ds-kit";
import { CodeBlock } from "./CodeBlock";
import styles from "./ComponentDoc.module.css";
import { DocTabList } from "./DocTabList";
import { DocNotes } from "./DocNotes";

const PREVIEW_FILL = { maxWidth: "20rem" } as const;

export function CurrencyInputDoc() {
  const [tab, setTab] = useState<"preview" | "variants">("preview");
  const [amount, setAmount] = useState<number | null>(1280);
  const [euro, setEuro] = useState<number | null>(980.5);

  return (
    <div>
      <header className={styles.hero}>
        <h2 className={styles.heroTitle}>CurrencyInput</h2>
        <p className={styles.lede}>
          A money amount. The symbol and grouping follow the currency and locale. Step defaults to
          0.01.
        </p>
      </header>
      <section className={styles.master} aria-labelledby="currencyinput-master">
        <div className={styles.masterHeader}>
          <h2 id="currencyinput-master" className={styles.masterTitle}>
            Master
          </h2>
          <p className={styles.masterSummary}>USD by default. The symbol sits beside the number and is not part of the typed value.</p>
          <DocTabList value={tab} onChange={(id) => setTab(id as "preview" | "variants")} />
        </div>
        {tab === "preview" ? (
          <div role="tabpanel" aria-label="Preview">
            <div className={styles.layout}>
              <div className={styles.canvas}>
                <div className={styles.previewFill} style={PREVIEW_FILL}>
                  <Field label="Amount" htmlFor="currency-amount">
                    <CurrencyInput id="currency-amount" currency="USD" value={amount} onChange={setAmount} />
                  </Field>
                </div>
              </div>
            </div>
            <DocNotes>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Wrap with Field. A plain number is NumberInput. Pair a Select when the person
                  chooses the currency code. Do not prefix an Input with a currency character.
                </p>
              </div>
              <CodeBlock code={'<Field label="Amount" htmlFor="amount"><CurrencyInput id="amount" currency="USD" /></Field>'} />
            </DocNotes>
          </div>
        ) : (
          <div className={styles.variants} role="tabpanel" aria-label="Variants">
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Euro, de-DE</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewFill} style={PREVIEW_FILL}>
                  <Field label="Amount" htmlFor="currency-eur">
                    <CurrencyInput
                      id="currency-eur"
                      currency="EUR"
                      locale="de-DE"
                      min={0}
                      value={euro}
                      onChange={setEuro}
                    />
                  </Field>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  currency is an ISO 4217 code. locale places the symbol and the decimal mark. min
                  keeps the amount from stepping below zero.
                </p>
              </div>
              <CodeBlock code={'<CurrencyInput id="amount" currency="EUR" locale="de-DE" min={0} />'} />
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Sizes</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewStack} style={PREVIEW_FILL}>
                  <Field label="Amount, small" htmlFor="currency-size-sm">
                    <CurrencyInput id="currency-size-sm" size="sm" currency="USD" defaultValue={1280} />
                  </Field>
                  <Field label="Amount, medium" htmlFor="currency-size-md">
                    <CurrencyInput id="currency-size-md" size="md" currency="USD" defaultValue={1280} />
                  </Field>
                  <Field label="Amount, large" htmlFor="currency-size-lg">
                    <CurrencyInput id="currency-size-lg" size="lg" currency="USD" defaultValue={1280} />
                  </Field>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Use sm for amounts inside table rows or line items, md in most forms, and lg when the amount
                  is the main thing on the screen, like a payment form.
                </p>
              </div>
              <CodeBlock
                code={[
                  '<CurrencyInput id="amount-sm" size="sm" currency="USD" defaultValue={1280} />',
                  '<CurrencyInput id="amount-md" size="md" currency="USD" defaultValue={1280} />',
                  '<CurrencyInput id="amount-lg" size="lg" currency="USD" defaultValue={1280} />',
                ].join("\n")}
              />
            </section>
          </div>
        )}
      </section>
    </div>
  );
}
