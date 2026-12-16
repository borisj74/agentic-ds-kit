import contract from "../../packages/kit/contracts/askdata.json";
import type { BlockDoc } from "./types";

export const askDataDoc: BlockDoc = {
  slug: "ask-data",
  label: "Ask data",
  name: "AskData",
  contract,
  lead: "Ask a question about business data and get one answer you can check: the figure, what it splits into, and how the agent worked it out.",
  details:
    "The answer sits in a Card inside the assistant message. A BarList shows the reasons, with a check row that says whether they add up to the total. Under it, the sentence, filters and query behind the answer, with Copy on the query. Save to board is the view's one primary, so Send stays soft. On a phone the footer stacks full width.",
  usage: `import { AskData } from "agentic-ds-kit";

export function AskPanel({ question, steps, answer, send }) {
  return (
    <main className="layout-content">
      <AskData
        title="Ask billing data"
        status="Reads Stripe and QuickBooks"
        question={question}          // { content, timestamp? }
        steps={steps}                // ChatStep[], collapsed into "4 steps · 3.2s"
        lead="Here is November by reason."
        answer={answer}              // { eyebrow?, title, meta?, figure, figureNote?, rows, total?, method?, source?, actions?, askLabel?, onAsk? }
        context={{ label: "Credit notes · November 2026", onRemove: clearContext }}
        placeholder="Ask a follow-up about credit notes"
        onSend={send}
      />
    </main>
  );
}`,
};
