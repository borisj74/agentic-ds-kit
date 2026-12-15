### Fixed

- Visually hidden text and joined ButtonGroup borders use spacing and border tokens in place of raw `-1px` margins, so `npx agentic-ds-kit review` passes on the kit's own files.
- The screen className guard (`screen-classname.test.mjs`) now also catches components imported from `ui/shared` (such as `AppNav`) and member tags (such as `<Tabs.Panel>`). It still doesn't see `className` passed through a `{...props}` spread; no current screen does this.
- Getting started now says layout around a kit component goes on a wrapper you own, not in its `className`.
- The IncidentTimelineScreen contract explains that "approved by" comes from a meta segment that starts with the English "Approved by ".
