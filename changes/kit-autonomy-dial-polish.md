### Changed

- **AutonomyDial matches its polished boards.** The stops read as one scale: words only, with "More oversight" and "More autonomy" named right above the track. The track now stays a row down to 480px of the dial's own width (was 640); below that it stacks, and the end labels stay above the first stop and below the last. The panel is gone: the chosen stop's promise sits on the card at body size, and a mono meta line under it shows Default, Saved, Saving… or the lock reason. The "default" Badge and the repeated stop name are gone.
- **AutonomyDial shows `appliesTo` without the "Applies to:" prefix.** This is a visible copy change wherever the dial appears: PlanReview (and PlanReviewScreen), WorkflowBuilderScreen's inspector and the AgentPermissions pattern.

### Deprecated

- **AutonomyDial `options[].icon`.** Stop icons are no longer rendered since the track polish. The field and the icons in `AUTONOMY_STOPS` stay, so existing code keeps compiling.
