"use client";

import { useState } from "react";
import { Pagination, Table } from "agentic-ds-kit";
import type { PaginationSize } from "agentic-ds-kit";
import { CodeBlock } from "./CodeBlock";
import styles from "./ComponentDoc.module.css";
import { DocTabList } from "./DocTabList";
import { DocNotes } from "./DocNotes";
import { ControlsPanel, SizeControl } from "./ControlsPanel";

const SIZES: PaginationSize[] = ["sm", "md"];

const TOTAL_ROWS = 240;

const INVOICE_COLUMNS = [
  { key: "invoice", header: "Invoice" },
  { key: "customer", header: "Customer" },
  { key: "amount", header: "Amount", numeric: true },
];

const CUSTOMERS = ["Northwind", "Acme", "Globex", "Initech", "Umbrella"];

/** The first rows on one page of a 240-row invoice list. */
function invoiceRows(page: number, pageSize: number, take: number) {
  const first = (page - 1) * pageSize;
  const length = Math.max(0, Math.min(take, pageSize, TOTAL_ROWS - first));
  return Array.from({ length }, (_, i) => {
    const n = first + i + 1;
    const amount = 120 + ((n * 37) % 900);
    return {
      invoice: `INV-${String(n).padStart(4, "0")}`,
      customer: CUSTOMERS[n % CUSTOMERS.length],
      amount: amount.toLocaleString("en-US", { style: "currency", currency: "USD" }),
    };
  });
}

function masterCode(page: number, size: PaginationSize) {
  const lines = ["<Pagination", `  page={${page}}`, "  pageCount={10}"];
  if (size !== "md") lines.push(`  size="${size}"`);
  lines.push("  onPageChange={() => {}}", "/>");
  return lines.join("\n");
}

export function PaginationDoc() {
  const [tab, setTab] = useState<"preview" | "variants">("preview");
  const [page, setPage] = useState(2);
  const [size, setSize] = useState<PaginationSize>("md");
  const [tablePage, setTablePage] = useState(2);
  const [pageSize, setPageSize] = useState(25);
  const [collapsePage, setCollapsePage] = useState(2);
  const [firstLastPage, setFirstLastPage] = useState(6);
  const [listPage, setListPage] = useState(3);

  return (
    <div>
      <header className={styles.hero}>
        <h2 className={styles.heroTitle}>Pagination</h2>
        <p className={styles.lede}>
          Previous, page numbers, ellipsis, Next. Optional first and last, rows per page and a status
          for table footers. Kit Buttons and Select. Not ButtonGroup.
        </p>
      </header>

      <section className={styles.master} aria-labelledby="pagination-master">
        <div className={styles.masterHeader}>
          <h2 id="pagination-master" className={styles.masterTitle}>
            Master
          </h2>
          <p className={styles.masterSummary}>
            Controlled page 2 of 10. Click pages or Previous/Next to change page. Size lives in the
            panel.
          </p>
          <DocTabList value={tab} onChange={(id) => setTab(id as "preview" | "variants")} />
        </div>

        {tab === "preview" ? (
          <div role="tabpanel" aria-label="Preview">
            <div className={styles.layout}>
              <div className={styles.canvas}>
                <div className={styles.previewRow}>
                  <Pagination page={page} pageCount={10} size={size} onPageChange={setPage} />
                </div>
              </div>
              <ControlsPanel>
                <SizeControl options={SIZES} value={size} onChange={setSize} />
              </ControlsPanel>
            </div>
            <DocNotes>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Page tables, long lists, and search results. Sits below a Table or DataTable. Not
                  ButtonGroup. Not Tabs. Do not invent cousins.
                </p>
              </div>
              <CodeBlock code={masterCode(page, size)} />
            </DocNotes>
          </div>
        ) : (
          <div className={styles.variants} role="tabpanel" aria-label="Variants">
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Table footer</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewPage}>
                  <Table
                    size="sm"
                    columns={INVOICE_COLUMNS}
                    rows={invoiceRows(tablePage, pageSize, 3)}
                    caption={`First 3 rows of page ${tablePage}`}
                  />
                  <Pagination
                    page={tablePage}
                    pageCount={Math.ceil(TOTAL_ROWS / pageSize)}
                    pageSize={pageSize}
                    pageSizeOptions={[10, 25, 50]}
                    totalCount={TOTAL_ROWS}
                    status="range"
                    showLabels={false}
                    onPageChange={setTablePage}
                    onPageSizeChange={setPageSize}
                  />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Below a Table: rows per page and the results range at the start, the pager at the
                  end. Picking a size calls onPageSizeChange, then onPageChange(1).
                </p>
              </div>
              <CodeBlock
                code={`<Pagination
  page={page}
  pageCount={Math.ceil(240 / pageSize)}
  pageSize={pageSize}
  pageSizeOptions={[10, 25, 50]}
  totalCount={240}
  status="range"
  showLabels={false}
  onPageChange={setPage}
  onPageSizeChange={setPageSize}
/>`}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Compact on narrow screens</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewNarrow}>
                  <Pagination
                    page={collapsePage}
                    pageCount={10}
                    collapse="narrow"
                    onPageChange={setCollapsePage}
                  />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  collapse=&ldquo;narrow&rdquo; switches to Previous, &ldquo;2 of 10&rdquo; and Next when
                  the container is under 480px. Screen readers hear &ldquo;Page 2 of 10&rdquo; when it
                  changes. Use compact to force that layout at every width.
                </p>
              </div>
              <CodeBlock code={`<Pagination page={2} pageCount={10} collapse="narrow" onPageChange={setPage} />`} />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>First and last</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewRow}>
                  <Pagination
                    page={firstLastPage}
                    pageCount={20}
                    showFirstLast
                    showLabels={false}
                    onPageChange={setFirstLastPage}
                  />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Long page counts: icon-only First page and Last page around the numbers.
                </p>
              </div>
              <CodeBlock
                code={`<Pagination
  page={6}
  pageCount={20}
  showFirstLast
  showLabels={false}
  onPageChange={setPage}
/>`}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>List with page status</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewFill}>
                  <Pagination
                    page={listPage}
                    pageCount={12}
                    showPages={false}
                    status="page"
                    onPageChange={setListPage}
                  />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Lists and feeds: &ldquo;Page 3 of 12&rdquo; at the start, Previous and Next at the
                  end.
                </p>
              </div>
              <CodeBlock
                code={`<Pagination
  page={3}
  pageCount={12}
  showPages={false}
  status="page"
  onPageChange={setPage}
/>`}
              />
            </section>
          </div>
        )}
      </section>
    </div>
  );
}
