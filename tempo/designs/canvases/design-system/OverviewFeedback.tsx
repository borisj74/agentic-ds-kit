import { Alert } from "../../../../packages/kit/ui/Alert";
import { Spinner } from "../../../../packages/kit/ui/Spinner";
import { Progress } from "../../../../packages/kit/ui/Progress";
import { Meter } from "../../../../packages/kit/ui/Meter";
import { Skeleton } from "../../../../packages/kit/ui/Skeleton";
import { Empty } from "../../../../packages/kit/ui/Empty";
import { LoadError } from "../../../../packages/kit/ui/LoadError";
import { Button } from "../../../../packages/kit/ui/Button";
import { Demo, Gallery, Row } from "./Chrome";

const two = { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--space-5)" } as const;

export default function OverviewFeedback() {
  return (
    <Gallery
      family="feedback"
      title="Feedback & status"
      description="How the system says what is happening: Alert for persistent messages, Spinner and Progress while work runs, Meter for a measured value, Skeleton while content loads, Empty and LoadError when there is nothing to show."
    >
      <Row name="Alert" note="info · success · warning · danger">
        <Alert variant="info" title="Sync scheduled">The next sync runs at 02:00 UTC.</Alert>
        <Alert variant="success" title="Payment received">Invoice INV-2041 is paid.</Alert>
        <Alert variant="warning" title="Budget at 85%">Runs will pause at 100% of the monthly budget.</Alert>
        <Alert variant="danger" title="Run failed">The agent lost access to the billing API.</Alert>
      </Row>
      <Row name="Spinner · Progress · Meter" note="work and measured values">
        <Demo label="spinner">
          <Spinner size="sm" />
          <Spinner size="md" />
          <Spinner size="lg" label="Loading runs" />
        </Demo>
        <div style={two}>
          <Progress value={64} label="Import" showValue />
          <Progress value={100} label="Upload" tone="success" showValue />
          <Meter value={72} label="Context window" showValue />
          <Meter value={92} label="Budget used" intent="danger" showValue />
        </div>
        <Demo label="shapes">
          <Progress value={40} shape="circle" ariaLabel="Progress" showValue />
          <Meter value={60} shape="semicircle" label="Score" showValue />
        </Demo>
      </Row>
      <Row name="Skeleton" note="text · circle · rect, layouts">
        <div style={two}>
          <Skeleton shape="text" lines={3} />
          <Skeleton layout="list" />
        </div>
      </Row>
      <Row name="Empty · LoadError" note="nothing to show, or failed to load">
        <div style={two}>
          <Empty
            kind="first-use"
            icon="Sparkles"
            title="No agents yet"
            description="Create an agent to start automating work."
            actions={<Button appearance="solid" mode="primary">New agent</Button>}
            outlined
            size="sm"
          />
          <LoadError message="Runs could not be loaded." reference="ERR-5021" size="sm" />
        </div>
      </Row>
    </Gallery>
  );
}
