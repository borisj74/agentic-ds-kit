import { FileUpload } from "../../../../packages/kit/ui/FileUpload";
import { Field } from "../../../../packages/kit/ui/Field";
import { Code, Demo, PageFrame, PageTitle, Row, Slot } from "./Chrome";

/** FileUpload is presentational: the app does the upload. These boards pass fixed file rows and a no-op picker. */
const noop = () => {};

const ROWS = [
  { id: "a", name: "invoice-q3.pdf", size: 1_240_000, progress: 64, status: "uploading" as const },
  { id: "b", name: "contract-signed.pdf", size: 482_000, status: "done" as const },
  { id: "c", name: "scan-0042.png", size: 14_800_000, status: "error" as const, error: "Larger than 10 MB" },
];

export function BoardFileUpload() {
  return (
    <PageFrame>
      <PageTitle
        title="File upload"
        description={
          <>
            <Code>FileUpload</Code> is a kit Choose files Button in a dashed drop zone, plus file rows built from kit Progress and
            Button. It never fetches: the app receives <Code>onFilesSelected</Code>, does the request, and passes back{" "}
            <Code>files</Code> with uploading / done / error status.
          </>
        }
      />

      <Row name="Variants" description="zone (default) is the dashed drop area. compact is the Button and limits line only, for drawers and tight forms. Both accept drops.">
        <Demo label="zone" align="start">
          <Slot width={520}>
            <FileUpload id="fu-zone" maxSizeLabel="PDF or PNG, max 10 MB, up to 5 files" onFilesSelected={noop} />
          </Slot>
        </Demo>
        <Demo label="compact" align="start">
          <Slot width={520}>
            <FileUpload id="fu-compact" variant="compact" maxSizeLabel="PDF, max 10 MB" onFilesSelected={noop} />
          </Slot>
        </Demo>
      </Row>

      <Row
        name="File rows"
        description={
          <>
            Status is words plus icon, never colour alone. <Code>onRemove</Code> adds a remove Button (X while uploading, Trash2
            after); <Code>onRetry</Code> adds Retry on error rows.
          </>
        }
      >
        <Slot width={560}>
          <FileUpload
            id="fu-rows"
            maxSizeLabel="PDF or PNG, max 10 MB, up to 5 files"
            onFilesSelected={noop}
            files={ROWS}
            onRemove={noop}
            onRetry={noop}
          />
        </Slot>
      </Row>

      <Row name="In a Field" description="Pass the Field htmlFor as id so the label names the Choose files Button. Field error sets error and adds its message to the Button's describedBy.">
        <Demo label="error" align="start">
          <Slot width={520}>
            <Field label="Attachments" htmlFor="fu-field" error="Attach at least one receipt.">
              <FileUpload id="fu-field" variant="compact" accept=".pdf,image/*" maxSizeLabel="PDF or image, max 10 MB" onFilesSelected={noop} />
            </Field>
          </Slot>
        </Demo>
        <Demo label="disabled" align="start">
          <Slot width={520}>
            <FileUpload id="fu-disabled" disabled maxSizeLabel="Uploads are paused" onFilesSelected={noop} />
          </Slot>
        </Demo>
      </Row>
    </PageFrame>
  );
}
