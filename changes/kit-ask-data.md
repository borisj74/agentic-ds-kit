### Added

- **AskData block.** Someone asks a question about business data and gets one answer they can check, in a Chat thread. The answer Card sits inside the assistant message. It shows the figure, a BarList of the reasons with a check row that says whether they add up to the total, how the agent worked it out (a sentence, the filters as Tags and the query in a CodeSnippet with Copy), and the source. The footer has Ask a follow-up, Share link and Save to board. Send is soft, so Save to board is the view's one primary.
- **Chat `card` part.** An assistant message can carry `{ type: "card", card }`, a kit Card the app composes, at the message's full width after the text. Existing parts are unchanged.
- **Card footer opt-ins.** `actions[].iconStart` now draws a leading icon on footer Buttons when set. `stackFooter` stacks the footer full width when the card is narrower than 30rem: the primary first, then the other action, then Ask. Both are off by default.
