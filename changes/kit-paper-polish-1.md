### Changed

- **NotificationStack: the bell panel caps at 32rem and the list scrolls under a fixed header and footer.** A hairline tops the footer only while the list scrolls. Read rows drop the hollow ring and keep the empty 12px marker slot, so titles stay in one lane. The time column fits its content, so dates like "Dec 12" sit beside "09:42" without wrapping. The docs demo groups items as "Needs you" (with a body and one action) and "Everything else" (one line), and plays live with Replay. Follow-up: Mark all read stays on its own bar in the narrow Drawer, because the Drawer `description` takes only a string.
- **ChangeSummary: each change is a kit Delta (md) level with its label.** The colour still follows the sentiment set per metric, so churn going down stays green. The summary sentence uses the primary text colour and the header icon is gone. The contract now lists `delta` under `contains`. The docs demo plays live with Replay.

### Fixed

- **RunningNow: waiting and failed items say "Needs you ·" and "Failed ·" as visible text before the activity**, as the contract's accessibility line says. Before, the word was for screen readers only. The docs now say the row overflow sits on the label line, not in a "+N" chip.
