import { ArrowRight } from "lucide-react";
import { Link } from "../../../../packages/kit/ui/Link";
import { Badge } from "../../../../packages/kit/ui/Badge";
import { Code, Demo, PageFrame, PageTitle, Row } from "./Chrome";

export function BoardLink() {
  return (
    <PageFrame>
      <PageTitle
        title="Link"
        description={
          <>
            Text that navigates: a native <Code>{"<a href>"}</Code>, or a router link through <Code>linkAs</Code>. Never an action (use
            Button), and never styled to look like a Button. Say where it goes, not &quot;click here&quot;.
          </>
        }
      />

      <Row name="inline" description="Default. Underlined and inherits the surrounding type, so it is not told apart by colour alone.">
        <p style={{ margin: 0, fontSize: "var(--type-size-body-sm)", lineHeight: 1.6 }}>
          Read the <Link href="#">billing guide</Link> first, then check the <Link href="#">invoice settings</Link>.
        </p>
      </Row>

      <Row name="standalone" description="A link on its own line, under a card or in a short list. body-sm label weight, underlined on hover.">
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
          <Link href="#" variant="standalone">
            Manage team
          </Link>
          <Link href="#" variant="standalone">
            View all invoices
          </Link>
        </div>
      </Row>

      <Row
        name="external"
        description={
          <>
            Opens a new tab with <Code>rel=&quot;noopener noreferrer&quot;</Code>, adds the ExternalLink icon and &quot;(opens in a new
            tab)&quot; for screen readers. Never set <Code>target</Code> by hand.
          </>
        }
      >
        <Demo label="inline">
          <span style={{ fontSize: "var(--type-size-body-sm)" }}>
            See the <Link href="https://status.example.com" external>
              status page
            </Link>
            .
          </span>
        </Demo>
        <Demo label="standalone">
          <Link href="https://status.example.com" variant="standalone" external>
            Status page
          </Link>
        </Demo>
      </Row>

      <Row
        name="chip"
        description="Announcement pill above a hero title or in a banner. A Badge md first, an aria-hidden ArrowRight last; the text between is the message. The tone lives on the Badge, never the pill."
      >
        <Demo label="chip">
          <Link href="#" variant="chip" aria-label="New: Dashboard 2.0 is here, read the changelog">
            <Badge tone="brand" size="md">
              New
            </Badge>
            Dashboard 2.0 is here
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </Demo>
        <Demo label="external">
          <Link href="https://example.com/changelog" variant="chip" external>
            <Badge tone="info" size="md">
              Docs
            </Badge>
            Read the release notes
          </Link>
        </Demo>
      </Row>
    </PageFrame>
  );
}
