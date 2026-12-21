### Fixed

- **Tabs that scroll sideways no longer push the page wider than a phone screen.** On narrow screens in Safari, a long `overflow="scroll"` tab row could widen its grid track and every parent with it; the Tabs grid now keeps one track that can shrink, so the row scrolls inside the page. `overflow="more"`, vertical and list-only Tabs keep their own tracks.
