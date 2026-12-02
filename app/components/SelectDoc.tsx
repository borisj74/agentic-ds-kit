"use client";

import { useState } from "react";
import { Field } from "agentic-ds-kit";
import { Select } from "agentic-ds-kit";
import type { SelectOption, SelectSize, SelectValueDisplay } from "agentic-ds-kit";
import { CodeBlock } from "./CodeBlock";
import styles from "./ComponentDoc.module.css";
import { DocTabList } from "./DocTabList";
import { DocNotes } from "./DocNotes";
import { ControlsPanel, RadioControl, SizeControl } from "./ControlsPanel";

const SIZES: SelectSize[] = ["sm", "md", "lg"];
const DISPLAYS: SelectValueDisplay[] = ["text", "tags"];
const FRUITS = [
  { value: "apple", label: "Apple" },
  { value: "banana", label: "Banana" },
  { value: "blueberry", label: "Blueberry" },
  { value: "grapes", label: "Grapes" },
  { value: "pineapple", label: "Pineapple" },
];
const CITIES = [
  { value: "amsterdam", label: "Amsterdam" },
  { value: "athens", label: "Athens" },
  { value: "belgrade", label: "Belgrade" },
  { value: "berlin", label: "Berlin" },
  { value: "chicago", label: "Chicago" },
  { value: "copenhagen", label: "Copenhagen" },
  { value: "dublin", label: "Dublin" },
  { value: "helsinki", label: "Helsinki" },
  { value: "lisbon", label: "Lisbon" },
  { value: "london", label: "London" },
  { value: "madrid", label: "Madrid" },
  { value: "oslo", label: "Oslo" },
  { value: "paris", label: "Paris" },
  { value: "prague", label: "Prague" },
  { value: "rome", label: "Rome" },
  { value: "stockholm", label: "Stockholm" },
  { value: "tokyo", label: "Tokyo" },
  { value: "toronto", label: "Toronto" },
  { value: "vienna", label: "Vienna" },
  { value: "warsaw", label: "Warsaw" },
  { value: "zagreb", label: "Zagreb" },
  { value: "zurich", label: "Zurich" },
];
const TEAMS = [
  { value: "design", label: "Design" },
  { value: "engineering", label: "Engineering" },
  { value: "marketing", label: "Marketing" },
  { value: "product", label: "Product" },
  { value: "sales", label: "Sales" },
  { value: "support", label: "Support" },
];
const MEMBERS: SelectOption[] = [
  { value: "ana", label: "Ana Ruiz", description: "ana@acme.com", avatar: {} },
  { value: "dana", label: "Dana Whit", description: "dana@acme.com", avatar: {} },
  { value: "lee", label: "Lee Park", description: "lee@acme.com", avatar: {} },
  { value: "omar", label: "Omar Haddad", description: "omar@acme.com", avatar: {} },
];
const ASSIGNEES: SelectOption[] = [
  { value: "none", label: "Unassigned", icon: "UserMinus" },
  { value: "ana", label: "Ana Ruiz", description: "Design", avatar: { presence: "online" } },
  { value: "dana", label: "Dana Whit", description: "Engineering", avatar: { presence: "away" } },
  { value: "lee", label: "Lee Park", description: "Support", avatar: { presence: "offline" } },
];
const STATUSES: SelectOption[] = [
  { value: "draft", label: "Draft", dot: "neutral" },
  { value: "sent", label: "Sent", dot: "info" },
  { value: "due", label: "Due soon", dot: "warning" },
  { value: "paid", label: "Paid", dot: "success" },
  { value: "overdue", label: "Overdue", dot: "danger" },
];
const PREVIEW_FILL = { maxWidth: "20rem" } as const;

function masterCode(size: SelectSize, display: SelectValueDisplay) {
  const tags = display === "tags";
  const lines = [
    `<Field label="${tags ? "Fruits" : "Fruit"}" htmlFor="${tags ? "fruits" : "fruit"}">`,
    "  <Select",
    `    id="${tags ? "fruits" : "fruit"}"`,
  ];
  if (tags) lines.push("    multiple", '    valueDisplay="tags"');
  lines.push(`    placeholder="${tags ? "Select fruits" : "Select a fruit"}"`, "    options={fruits}");
  if (size !== "md") lines.push(`    size="${size}"`);
  lines.push("  />", "</Field>");
  return lines.join("\n");
}

export function SelectDoc() {
  const [tab, setTab] = useState<"preview" | "variants">("preview");
  const [size, setSize] = useState<SelectSize>("md");
  const [display, setDisplay] = useState<SelectValueDisplay>("text");
  const [previewFruits, setPreviewFruits] = useState<string | string[]>(["apple", "banana"]);
  const [teams, setTeams] = useState<string | string[]>([
    "design",
    "engineering",
    "marketing",
    "product",
  ]);
  const [fruit, setFruit] = useState<string | string[]>("");
  const [fruits, setFruits] = useState<string | string[]>(["apple", "banana"]);
  const [checkedFruits, setCheckedFruits] = useState<string | string[]>([
    "apple",
    "banana",
    "blueberry",
    "grapes",
  ]);
  const [city, setCity] = useState<string | string[]>("");
  const [member, setMember] = useState<string | string[]>("");
  const [assignee, setAssignee] = useState<string | string[]>("ana");
  const [status, setStatus] = useState<string | string[]>("paid");
  const [reviewers, setReviewers] = useState<string | string[]>(["ana", "lee"]);
  const [statusFilter, setStatusFilter] = useState<string | string[]>(["due", "overdue"]);

  return (
    <div>
      <header className={styles.hero}>
        <h2 className={styles.heroTitle}>Select</h2>
        <p className={styles.lede}>
          Choose from a list. Field trigger, kit DropdownMenu panel. One piece. multiple for several
          values. searchable for a long fixed list. Not a native select.
        </p>
      </header>

      <section className={styles.master} aria-labelledby="select-master">
        <div className={styles.masterHeader}>
          <h2 id="select-master" className={styles.masterTitle}>
            Master
          </h2>
          <p className={styles.masterSummary}>
            Placeholder until you pick a fruit. Size lives in the panel. Multiple, checkboxes, and
            search are variants.
          </p>
          <DocTabList value={tab} onChange={(id) => setTab(id as "preview" | "variants")} />
        </div>

        {tab === "preview" ? (
          <div role="tabpanel" aria-label="Preview">
            <div className={styles.layout}>
              <div className={styles.canvas}>
                <div className={styles.previewFill} style={PREVIEW_FILL}>
                  {display === "tags" ? (
                    <Field label="Fruits" htmlFor="select-fruit-tags">
                      <Select
                        id="select-fruit-tags"
                        size={size}
                        multiple
                        valueDisplay="tags"
                        placeholder="Select fruits"
                        options={FRUITS}
                        value={previewFruits}
                        onChange={setPreviewFruits}
                      />
                    </Field>
                  ) : (
                    <Field label="Fruit" htmlFor="select-fruit">
                      <Select
                        id="select-fruit"
                        size={size}
                        placeholder="Select a fruit"
                        options={FRUITS}
                        value={fruit}
                        onChange={setFruit}
                      />
                    </Field>
                  )}
                </div>
              </div>
              <ControlsPanel>
                <SizeControl options={SIZES} value={size} onChange={setSize} />
                <RadioControl label="Value display" options={DISPLAYS} value={display} onChange={setDisplay} />
              </ControlsPanel>
            </div>
            <DocNotes>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Wrap with Field. Use multiple for several values in a menu. searchable for a
                  long fixed list. Typed or async search is Combobox. Tags with an inline filter
                  are MultiSelect. Do not invent SelectTrigger or SelectContent.
                </p>
              </div>
              <CodeBlock code={masterCode(size, display)} />
            </DocNotes>
          </div>
        ) : (
          <div className={styles.variants} role="tabpanel" aria-label="Variants">
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Multiple</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewFill} style={PREVIEW_FILL}>
                  <Field label="Fruits" htmlFor="select-fruits">
                    <Select
                      id="select-fruits"
                      multiple
                      placeholder="Select fruits"
                      options={FRUITS}
                      value={fruits}
                      onChange={setFruits}
                    />
                  </Field>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  multiple keeps the menu open and checks each pick. Trigger lists the labels.
                  MultiSelect is the field with removable tags and an inline filter.
                </p>
              </div>
              <CodeBlock code={'<Select id="fruits" multiple placeholder="Select fruits" options={fruits} />'} />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Checkboxes</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewFill} style={PREVIEW_FILL}>
                  <Field label="Fruits" htmlFor="select-checkboxes">
                    <Select
                      id="select-checkboxes"
                      multiple
                      itemCheck="checkbox"
                      maxVisible={2}
                      placeholder="Select fruits"
                      options={FRUITS}
                      value={checkedFruits}
                      onChange={setCheckedFruits}
                    />
                  </Field>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  itemCheck=&quot;checkbox&quot; composes kit Checkbox in the menu. After maxVisible
                  labels, the trigger shows a kit Badge with the overflow count. Not
                  DropdownMenuCheckboxItem.
                </p>
              </div>
              <CodeBlock
                code={
                  '<Select id="fruits" multiple itemCheck="checkbox" maxVisible={2} placeholder="Select fruits" options={fruits} />'
                }
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Tags</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewFill} style={PREVIEW_FILL}>
                  <Field label="Teams" htmlFor="select-tags">
                    <Select
                      id="select-tags"
                      multiple
                      valueDisplay="tags"
                      itemCheck="checkbox"
                      maxVisible={2}
                      placeholder="Select teams"
                      options={TEAMS}
                      value={teams}
                      onChange={setTeams}
                    />
                  </Field>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  valueDisplay=&quot;tags&quot; shows each pick as a removable kit Tag that wraps
                  inside the field. The X deselects without opening the menu. Tags sit beside the
                  trigger button, not inside it: Tab visits each remove, then the trigger.
                  maxVisible still caps Tags with the +N Badge.
                </p>
              </div>
              <CodeBlock
                code={
                  '<Select id="teams" multiple valueDisplay="tags" itemCheck="checkbox" maxVisible={2} placeholder="Select teams" options={teams} />'
                }
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Search</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewFill} style={PREVIEW_FILL}>
                  <Field label="City" htmlFor="select-search">
                    <Select
                      id="select-search"
                      searchable
                      placeholder="Select a city"
                      options={CITIES}
                      value={city}
                      onChange={setCity}
                    />
                  </Field>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  searchable puts a kit Input at the top of the panel and filters labels. Use it
                  for a long fixed list. Command still owns command palettes, not this.
                </p>
              </div>
              <CodeBlock
                code={'<Select id="city" searchable placeholder="Select a city" options={cities} />'}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Team member</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewFill} style={PREVIEW_FILL}>
                  <Field label="Team member" htmlFor="select-member">
                    <Select
                      id="select-member"
                      placeholder="Select a team member"
                      options={MEMBERS}
                      value={member}
                      onChange={setMember}
                    />
                  </Field>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Option avatar puts a kit Avatar before the label, named by the label and hidden from
                  screen readers. description is the email, muted after the name. Search and typeahead
                  match the name only. The picked person&apos;s avatar leads the trigger.
                </p>
              </div>
              <CodeBlock code={'<Select id="member" placeholder="Select a team member" options={[{ value: "ana", label: "Ana Ruiz", description: "ana@acme.com", avatar: {} }]} />'} />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Assignee</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewFill} style={PREVIEW_FILL}>
                  <Field label="Assignee" htmlFor="select-assignee">
                    <Select
                      id="select-assignee"
                      options={ASSIGNEES}
                      value={assignee}
                      onChange={setAssignee}
                    />
                  </Field>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Presence on the avatar is read as a word after the name, on the row and the trigger.
                  An option without a person, like Unassigned, takes an icon instead. Avatar wins over
                  dot and icon if more than one is set.
                </p>
              </div>
              <CodeBlock code={'<Select id="assignee" options={[{ value: "none", label: "Unassigned", icon: "UserMinus" }, { value: "ana", label: "Ana Ruiz", description: "Design", avatar: { presence: "online" } }]} />'} />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Status</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewFill} style={PREVIEW_FILL}>
                  <Field label="Status" htmlFor="select-status">
                    <Select
                      id="select-status"
                      options={STATUSES}
                      value={status}
                      onChange={setStatus}
                    />
                  </Field>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Option dot puts an 8px status dot in the icon slot. It is decorative: the label says the
                  status in words. The picked status&apos;s dot leads the trigger.
                </p>
              </div>
              <CodeBlock code={'<Select id="status" options={[{ value: "paid", label: "Paid", dot: "success" }, { value: "overdue", label: "Overdue", dot: "danger" }]} />'} />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Tags with avatars</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewFill} style={PREVIEW_FILL}>
                  <Field label="Reviewers" htmlFor="select-reviewers">
                    <Select
                      id="select-reviewers"
                      multiple
                      valueDisplay="tags"
                      placeholder="Select reviewers"
                      options={MEMBERS}
                      value={reviewers}
                      onChange={setReviewers}
                    />
                  </Field>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  With valueDisplay=&quot;tags&quot;, each Tag leads with the option&apos;s avatar, named by
                  the label and hidden from screen readers. Presence, shape and custom initials stay on
                  the menu rows.
                </p>
              </div>
              <CodeBlock code={'<Select id="reviewers" multiple valueDisplay="tags" placeholder="Select reviewers" options={members} />'} />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Tags with dots</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewFill} style={PREVIEW_FILL}>
                  <Field label="Statuses" htmlFor="select-status-tags">
                    <Select
                      id="select-status-tags"
                      multiple
                      valueDisplay="tags"
                      placeholder="Select statuses"
                      options={STATUSES}
                      value={statusFilter}
                      onChange={setStatusFilter}
                    />
                  </Field>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Each Tag leads with the option&apos;s status dot. The label says the status. Avatar wins
                  over dot; an option icon is not shown on a Tag.
                </p>
              </div>
              <CodeBlock code={'<Select id="statuses" multiple valueDisplay="tags" options={[{ value: "due", label: "Due soon", dot: "warning" }, { value: "overdue", label: "Overdue", dot: "danger" }]} />'} />
            </section>
          </div>
        )}
      </section>
    </div>
  );
}
