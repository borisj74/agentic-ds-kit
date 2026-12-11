import type { ButtonAppearance, ButtonMode } from "../Button/Button.types";
import type { KitIcon } from "../Button/lucideName";
import type { ComponentPropsWithoutRef, Ref } from "react";
import type { CellSize, CellValue } from "../Cell/Cell.types";
import type { TableState } from "../Table/Table.types";

export type DataTableColumnType = "text" | "number";

export type DataTableSort = "asc" | "desc";

export type DataTableSortValue = string | number | Date;

export interface DataTableColumn {
  key: string;
  header: string;
  type?: DataTableColumnType;
  sortable?: boolean;
  /** Value to sort this column by, e.g. the number behind "$1,200.00" or the Date behind "Mar 4". */
  sortValue?: (row: DataTableRow) => DataTableSortValue;
  /** CSS width for the column, e.g. "8rem" or "20%". Drops the default text-column minimum; the column never gets narrower than its content. */
  width?: string;
  /** CSS min-width; replaces the default text-column minimum. */
  minWidth?: string;
  /** Let cell text and the header label wrap so the table fits its container instead of scrolling. */
  wrap?: boolean;
  /**
   * Hide the column (header and cells) below 30rem of the table's own width (half of --grid-breakpoint-md, less a gutter),
   * so a narrow table keeps only the columns that matter. Keep the row's name column visible.
   */
  hideBelow?: "sm";
}

export interface DataTableFilter {
  key: string;
  label: string;
}

export interface DataTableBulkAction {
  id: string;
  label: string;
  appearance?: ButtonAppearance;
  mode?: ButtonMode;
  iconStart?: KitIcon;
  onClick: (ids: string[]) => void;
}

export type DataTableCell = string | number | CellValue;

export type DataTableRow = Record<string, DataTableCell>;

/** Root attributes the kit sets itself. */
type DataTableOwnedKeys = "children" | "data-size";

/** `ref`, `className` and other attributes land on the root `<div>` (toolbar + table). */
export interface DataTableProps extends Omit<ComponentPropsWithoutRef<"div">, DataTableOwnedKeys> {
  caption?: string;
  /** Names the table when there is no caption, e.g. the title of the Card around it. */
  ariaLabel?: string;
  selectable?: boolean;
  toolbar?: boolean;
  searchPlaceholder?: string;
  filters?: DataTableFilter[];
  columnSettings?: boolean;
  cellSize?: CellSize;
  columns: DataTableColumn[];
  rows: DataTableRow[];
  emptyMessage?: string;
  /** loading: header plus skeleton rows. empty: Empty with emptyMessage. error: LoadError with errorMessage. Same as Table. */
  state?: TableState;
  /** state="error": what failed, e.g. "Couldn’t load invoices." */
  errorMessage?: string;
  /** state="error": shows the Try again Button. */
  onRetry?: () => void;
  onSelectionChange?: (ids: string[]) => void;
  bulkActions?: DataTableBulkAction[];
  ref?: Ref<HTMLDivElement>;
}
