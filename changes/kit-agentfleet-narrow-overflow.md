### Fixed

- **AgentFleet's sub-agent rows fit narrow containers.** Below 40rem (`--grid-breakpoint-sm`) a sub-agent row wraps: the icon and name stay on the first line, and Review, status, elapsed and cost move to a second line under the name. The cost stays whole and nothing sticks out past the card. Before, the fixed status, elapsed and cost cells pushed the row about 50px past a 390px-wide container and squeezed the name to nothing.
- **AgentFleet's expanded stats go two by two below 40rem.** Cost, Time, Done and Waiting were four columns that overlapped their dividers in a narrow card.
- **A long elapsed time or a large cost widens its own cell** instead of spilling into the next one, and a stat value too wide for a narrow cell wraps instead of crossing the divider. Usual values line up as before, and wide layouts look the same.
