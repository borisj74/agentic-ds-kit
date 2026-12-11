import { Canvas, Storyboard } from "tempo-sdk/canvas";
import OverviewButtons from "./OverviewButtons";
import OverviewSelectionControls from "./OverviewSelectionControls";
import OverviewTextInputs from "./OverviewTextInputs";
import OverviewBadgesIdentity from "./OverviewBadgesIdentity";
import OverviewFeedback from "./OverviewFeedback";
import OverviewPickersMenus from "./OverviewPickersMenus";
import OverviewContainmentNav from "./OverviewContainmentNav";

export default function DesignSystemOverviewCanvas() {
  return (
    <Canvas name="Design system" backgroundColor="#232323">
      <Storyboard id="OverviewButtons" name="Buttons & actions" component={OverviewButtons} layout={{ x: 0, y: 0 }} />
      <Storyboard id="OverviewSelectionControls" name="Selection controls" component={OverviewSelectionControls} layout={{ x: 1100, y: 0 }} />
      <Storyboard id="OverviewTextInputs" name="Text inputs & fields" component={OverviewTextInputs} layout={{ x: 2200, y: 0 }} />
      <Storyboard id="OverviewBadgesIdentity" name="Badges, tags & identity" component={OverviewBadgesIdentity} layout={{ x: 0, y: 1300 }} />
      <Storyboard id="OverviewFeedback" name="Feedback & status" component={OverviewFeedback} layout={{ x: 1100, y: 1300 }} />
      <Storyboard id="OverviewPickersMenus" name="Pickers & menus" component={OverviewPickersMenus} layout={{ x: 2200, y: 1300 }} />
      <Storyboard id="OverviewContainmentNav" name="Containment & navigation" component={OverviewContainmentNav} layout={{ x: 1100, y: 2800 }} />
    </Canvas>
  );
}
