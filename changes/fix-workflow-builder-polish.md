### Fixed

- **WorkflowBuilderScreen connectors end at the cards.** Lines between steps stop at each card's border, where a hollow port sits on the edge (also on the Condition card before the split). The split under a Condition is one joined stroke with rounded elbows and no dot on the joint, and each + insert point covers the line behind it.
- **WorkflowBuilderScreen's step library rows show their hover and focus.** The library lists on the card surface, so ListView's drill-row hover and focus ring read as they do elsewhere, and step descriptions are shorter and wrap to two lines instead of cutting off.
