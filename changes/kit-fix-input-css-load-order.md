### Fixed

- **`Input` keeps its icon, text and slots on one row whatever order the stylesheets load in.** In an app that loaded the shared field styles after `Input`'s own, the field fell back to `display: block` and its contents stacked.
