### Changed

- **AnomalyDetail reads as a case file.** One plain caution deadline under the header (`deadline`), a chart that numbers the key moments and shades the gap (`chart` now passes `markers`, `fillBetween`, `xBand`, `annotations`, `gridValues` and `legend` to LineChart), and one "What <agent> considered" Card holding the likely cause above the causes ruled out or not checked yet, with Check now on unverified rows (`onCheckAlternative`). The cause cites its evidence by number (`cause.evidenceIds`), and Evidence reads oldest first, numbered to match the chart. The separate "Checked and ruled out" card is gone; the cause eyebrow no longer repeats the agent. New KitLabels keys: `anomalyDeadline`, `anomalyConsidered`, `anomalyConsideredCount`, `anomalyEvidenceSpan`, `anomalyBackedBy`, `anomalyCheckNow`.

### Added

- **LineChart key-moment markers, a caution gap and plain end labels, all opt-in.** `markers` draws dotted guides with numbered steps and a label in a band above the plot; `fillBetween.tone: "caution"` and `fillBetween.callout` tint a gap in the warning tone and label it inside the plot; `series.endLabel` writes the series name and last value at the line's end; `legend` (`auto`, `none`, `narrow`) and `gridValues` quiet the chart. Defaults are unchanged.
- **ActivityFeed history can read oldest first, numbered.** `order: "oldest"` and `numbered` (history only) list one record's events from the start, with a step number in a ring on the rail. Defaults are unchanged.
