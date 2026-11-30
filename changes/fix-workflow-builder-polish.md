### Fixed

- **WorkflowBuilderScreen connectors end at the cards.** Lines between steps stop at each card's border, where a hollow port sits on the edge. Each + insert point sits in a gap in the line, with nothing behind the Button, so no backing box shows in dark mode.
- **WorkflowBuilderScreen's Condition split is one clean path per branch.** A port on the Condition card, a stem to a junction port, then one line per path with a rounded elbow down to a port just above its Yes or No label. The path a test run took is in the accent colour end to end, and it never overlaps the neutral path.
- **WorkflowBuilderScreen's step library.** No empty band between the panel header and the search. The library lists on the card surface, so ListView's drill-row hover and focus ring read as they do elsewhere. Step descriptions are shorter and wrap to two lines instead of cutting off.
