### Changed

- **AgentsListScreen reads more clearly.** Agent names now lead each row in full ink at 14px. Success over 7 days is a neutral bar with a mono percent, and turns amber only for an agent that needs attention. Cost uses mono tabular figures. A Draft shows dashes for Success and Cost instead of "No runs" and "$0.00".
- **AgentsListScreen cards on phones carry their own on/off Switch.** Each card's note now leads with the status word, then the last run and the success rate: "Active · 12 min ago · 97% success". The note replaces the owner and the card's status Badge; the Table keeps the Badge. The detail Drawer still opens from the card.
- **The AgentsListScreen sample shows the needs-attention Alert by default.** Dunning's waiting plan ("A plan waits for your OK…") now shows in the page Alert. The Drawer's Alert title reads "{agent} needs attention" instead of "{agent} is failing".
