import { Slider } from "../../../../packages/kit/ui/Slider";
import { ControlledSlider } from "./ControlledSlider";
import { Code, Demo, PageFrame, PageTitle, Row } from "./Chrome";

export function BoardSlider() {
  return (
    <PageFrame>
      <PageTitle
        title="Slider"
        description={
          <>
            A value or a range along a track. Controlled only: <Code>value</Code> is required and changes arrive through{" "}
            <Code>onValueChange</Code>. One piece — a two-number <Code>value</Code> is the range slider and{" "}
            <Code>orientation</Code> is the vertical one. Thumbs are <Code>role=&quot;slider&quot;</Code>, not a native range input.
          </>
        }
      />

      <Row name="Single value" description="One thumb. Arrow keys move by step, PageUp/PageDown by ten steps, Home/End jump to min and max.">
        <Demo label="0–100">
          <ControlledSlider aria-label="Volume" initial={33} />
        </Demo>
        <Demo label="step 10">
          <ControlledSlider aria-label="Opacity" initial={60} step={10} />
        </Demo>
        <Demo label="min/max">
          <ControlledSlider aria-label="Corner step" initial={2} min={0} max={6} step={1} />
        </Demo>
      </Row>

      <Row name="Range" description="Pass [min, max]. Thumbs cannot cross; a track press moves the nearest one.">
        <Demo label="[25, 75]">
          <ControlledSlider aria-label="Price range" initial={[25, 75]} />
        </Demo>
        <Demo label="[10, 40]">
          <ControlledSlider aria-label="Price range" initial={[10, 40]} />
        </Demo>
      </Row>

      <Row name="Orientation & states" description="Vertical draws an 8rem track. disabled removes thumbs from the tab order and sets aria-disabled; error marks each thumb aria-invalid (Field sets it).">
        <Demo label="vertical">
          <ControlledSlider aria-label="Level" initial={60} orientation="vertical" />
        </Demo>
        <Demo label="disabled">
          <div style={{ width: 280 }}>
            <Slider aria-label="Volume" value={50} disabled />
          </div>
        </Demo>
        <Demo label="error">
          <div style={{ width: 280 }}>
            <Slider aria-label="Budget" value={90} error />
          </div>
        </Demo>
      </Row>
    </PageFrame>
  );
}
