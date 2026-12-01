/**
 * Which Paper boards each kit component gets, read against its contract.
 *
 * A board is one variant (the contract's enum props in `axes`, in contract value order) in one
 * state, light: `Button · Solid · Primary · Disabled`. Each variant also gets one dark board with
 * all its states: `Button · Solid · Primary · Dark`. Sizes get one board: `Button · Sizes`.
 * The /frame/components/[slug] route renders exactly these, tagged `data-paper-board`.
 * Hover and focus have no prop: the frame marks them `data-paper-force` and the extractor applies
 * the component's own `:hover` / `:focus-visible` rules.
 */
import { contractFor } from "./component-guidance";

export type ForcedState = "hover" | "focus";

export type SpecimenState = {
  name: string;
  props?: Record<string, unknown>;
  force?: ForcedState;
};

export type SpecimenSpec = {
  id: string;
  label: string;
  /** Enum props whose every value combination is a variant. */
  axes: string[];
  states: SpecimenState[];
  /** Adds a `· Sizes` board from the contract's `size` values. */
  sizes?: boolean;
};

export type PaperBoard = {
  name: string;
  theme: "light" | "dark";
  /** Axis props for this variant. */
  props: Record<string, unknown>;
  /** One state on a light board; every state on a dark board; every size on a sizes board. */
  states: SpecimenState[];
  sizes?: string[];
};

const INTERACTIVE: SpecimenState[] = [
  { name: "Default" },
  { name: "Hover", force: "hover" },
  { name: "Focus", force: "focus" },
  { name: "Disabled", props: { disabled: true } },
  { name: "Loading", props: { loading: true } },
];

/** Batch 1: what new screens need most. Later batches add specs here. */
export const PAPER_SPECIMENS: SpecimenSpec[] = [
  { id: "button", label: "Button", axes: ["appearance", "mode"], states: INTERACTIVE, sizes: true },
  { id: "iconbutton", label: "IconButton", axes: ["appearance", "mode"], states: INTERACTIVE, sizes: true },
  {
    id: "input",
    label: "Input",
    axes: [],
    states: [
      { name: "Default" },
      { name: "Hover", props: { demo: "hover" } },
      { name: "Focus", props: { demo: "focus" } },
      { name: "Disabled", props: { disabled: true } },
      { name: "Error", props: { error: true } },
    ],
    sizes: true,
  },
  {
    id: "field",
    label: "Field",
    axes: ["labelPosition"],
    states: [
      { name: "Default" },
      { name: "Optional", props: { optional: true } },
      { name: "Required", props: { required: true } },
      { name: "Changed", props: { changed: true } },
      { name: "Error", props: { error: "Enter a VAT number with 9 digits." } },
    ],
  },
  {
    id: "select",
    label: "Select",
    axes: [],
    states: [{ name: "Default" }, { name: "Disabled", props: { disabled: true } }, { name: "Error", props: { error: true } }],
    sizes: true,
  },
  {
    id: "badge",
    label: "Badge",
    axes: ["appearance", "tone"],
    states: [{ name: "Default" }, { name: "Removable", props: { removable: true } }, { name: "Disabled", props: { disabled: true } }],
    sizes: true,
  },
  { id: "card", label: "Card", axes: ["size"], states: [{ name: "Default" }, { name: "Flush", props: { flush: true } }] },
  { id: "tabs", label: "Tabs", axes: ["variant"], states: [{ name: "Default" }], sizes: true },
  { id: "pageheader", label: "PageHeader", axes: ["breadcrumbSeparator"], states: [{ name: "Default" }] },
  { id: "appheader", label: "AppHeader", axes: ["radius"], states: [{ name: "Default" }, { name: "Search", props: { search: true } }] },
  { id: "sidenav", label: "SideNav", axes: ["radius"], states: [{ name: "Open", props: { open: true } }, { name: "Closed", props: { open: false } }] },
];

type ContractProp = { type?: string; values?: unknown[] };

export function contractProps(id: string): Record<string, ContractProp> {
  const props = (contractFor(id) as { props?: Record<string, ContractProp> } | undefined)?.props;
  return props ?? {};
}

export function enumValues(id: string, prop: string): string[] {
  const values = contractProps(id)[prop]?.values;
  return Array.isArray(values) ? values.map(String) : [];
}

export function specimenFor(id: string): SpecimenSpec | undefined {
  return PAPER_SPECIMENS.find((spec) => spec.id === id);
}

const title = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

function variants(spec: SpecimenSpec): Record<string, string>[] {
  return spec.axes.reduce<Record<string, string>[]>(
    (combos, axis) => combos.flatMap((combo) => enumValues(spec.id, axis).map((value) => ({ ...combo, [axis]: value }))),
    [{}],
  );
}

/** Every board for one component, in drawing order: light variant × state, dark per variant, then sizes. */
export function boardsFor(spec: SpecimenSpec): PaperBoard[] {
  const boards: PaperBoard[] = [];
  const combos = variants(spec);
  for (const combo of combos) {
    const variantName = [spec.label, ...spec.axes.map((axis) => title(combo[axis]))].join(" · ");
    for (const state of spec.states) {
      boards.push({ name: `${variantName} · ${state.name}`, theme: "light", props: combo, states: [state] });
    }
  }
  for (const combo of combos) {
    const variantName = [spec.label, ...spec.axes.map((axis) => title(combo[axis]))].join(" · ");
    boards.push({ name: `${variantName} · Dark`, theme: "dark", props: combo, states: spec.states });
  }
  if (spec.sizes) {
    boards.push({ name: `${spec.label} · Sizes`, theme: "light", props: {}, states: [spec.states[0]], sizes: enumValues(spec.id, "size") });
  }
  return boards;
}
