### Added

- **ChangeSummary `layout="compact"`.** A framed card with the metrics as figures side by side (2 by 2 under 40rem of its width): the label, the after value large, the Delta with "· worse" when the move is bad, and "from {before}". `list` and `strip` are unchanged.
- **CommentThread `beforeComposer`.** An optional slot between the thread and the composer, for a block's own labelled control. Nothing changes without it.
- **InlineDiff `wrapLines`.** Opt-in: below 40rem of the card's own width, long lines wrap under their own text instead of scrolling sideways. Default off.

### Changed

- **ChangeReview reads as a checklist.** A Progress of files done sits beside the title, the summary is ChangeSummary compact, and the changed files sit in a Card grouped To review and Done. Reviewed, Reject file and Accept file now come after the diff, the Comment on Select sits inside the comments card, and J / K walk the list's grouped order. The duplicate "Not reviewed" text is gone from rows and the file header. No prop changes.
