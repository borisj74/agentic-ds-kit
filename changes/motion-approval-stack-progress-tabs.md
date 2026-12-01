### Changed

- **Progress and Meter bars glide to new values.** The fill slides on a transform over the enter timing instead of jumping. ApprovalCard's countdown drains smoothly as a result.
- **Tabs and SegmentedControl move calmly.** The line Tabs underline glides to the selected tab. Segmented thumbs crossfade in place. Panels stay mounted once shown, so inputs and scroll survive a switch, and the shown panel fades in.
- **ApprovalCard rises in.** When you approve or deny while it is on screen, the card fades out first and then the resolved row rises in where it was.
- **New NotificationStack items glide in.** Rows below them slide down instead of jumping, then the new item rises in. Toast rises in out of a light blur, and when it closes it fades out before it leaves.
- None of this moves under reduced motion.
