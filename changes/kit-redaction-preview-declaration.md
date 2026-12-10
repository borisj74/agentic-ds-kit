### Changed

- **RedactionPreview puts the rules first.** One row per type with its Switch, label, "sent as [Placeholder]" and count, then the text exactly as the model receives it ("What <destination> receives"). A "6 of 6 masked" meta sits beside "Found in this message". The type Tag row and the footer note are gone; the region Badge (sm soft neutral) moves to the end of the title row, which the card now draws itself, as AgentSteering does. On a narrow card the placeholder moves under the label.
- **RedactionPreview placeholders use the label, which changes what onSend sends.** onSend now sends `[Email]` and `[Card number]` instead of `[email]` and `[card]` (with keepLast still `[Card number •••• 4242]`). Update anything that parses the masked text.
- **RedactionPreview locked rules stay readable.** They keep their label at full strength with a Lock icon and the reason beside it. The `lockedReason` default is now "Secrets stay masked, always".
- **RedactionPreview first load is still.** No entrance animation; only a placeholder whose rule flips crossfades, and not under reduced motion.
