import { Select } from "../../../../packages/kit/ui/Select";
import { Combobox } from "../../../../packages/kit/ui/Combobox";
import { MultiSelect } from "../../../../packages/kit/ui/MultiSelect";
import { DropdownMenu } from "../../../../packages/kit/ui/DropdownMenu";
import { DatePicker } from "../../../../packages/kit/ui/DatePicker";
import { Field } from "../../../../packages/kit/ui/Field";
import { Gallery, Row } from "./Chrome";

const two = { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--space-5)" } as const;

const MODELS = [
  { value: "fast", label: "Fast model" },
  { value: "balanced", label: "Balanced model" },
  { value: "deep", label: "Deep reasoning" },
];

export default function OverviewPickersMenus() {
  return (
    <Gallery
      family="pickers & menus"
      title="Pickers & menus"
      description="Choosing from a list. Select for a short known list, Combobox when typing narrows it, MultiSelect for several values, DatePicker for dates, DropdownMenu for actions rather than values. The menu below is shown open."
    >
      <Row name="Select · Combobox" note="one value">
        <div style={two}>
          <Field label="Model" htmlFor="ov-sel-1">
            <Select id="ov-sel-1" options={MODELS} defaultValue="balanced" />
          </Field>
          <Field label="Customer" htmlFor="ov-cbx-1">
            <Combobox
              id="ov-cbx-1"
              placeholder="Search customers"
              options={[
                { value: "acme", label: "Acme Corp" },
                { value: "globex", label: "Globex" },
              ]}
            />
          </Field>
        </div>
      </Row>
      <Row name="MultiSelect · DatePicker" note="many values, dates">
        <div style={two}>
          <Field label="Regions" htmlFor="ov-ms-1">
            <MultiSelect
              id="ov-ms-1"
              defaultValue={["eu", "us"]}
              options={[
                { value: "eu", label: "Europe" },
                { value: "us", label: "United States" },
                { value: "apac", label: "Asia Pacific" },
              ]}
            />
          </Field>
          <Field label="Due date" htmlFor="ov-dp-1">
            <DatePicker id="ov-dp-1" defaultValue="2026-12-18" />
          </Field>
        </div>
      </Row>
      <Row name="DropdownMenu" note="actions, open state">
        <div style={{ height: 260 }}>
          <DropdownMenu
            trigger="Actions"
            appearance="outline"
            mode="neutral"
            open
            groups={[
              {
                items: [
                  { id: "rerun", label: "Re-run", icon: "RefreshCw", shortcut: "R" },
                  { id: "dup", label: "Duplicate", icon: "Copy" },
                ],
              },
              {
                heading: "Danger zone",
                items: [{ id: "delete", label: "Delete run", icon: "Trash2" }],
              },
            ]}
          />
        </div>
      </Row>
    </Gallery>
  );
}
