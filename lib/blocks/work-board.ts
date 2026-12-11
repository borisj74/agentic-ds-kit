import contract from "../../packages/kit/contracts/workboard.json";
import type { BlockDoc } from "./types";

export const workBoardDoc: BlockDoc = {
  slug: "work-board",
  label: "Work board",
  name: "WorkBoard",
  contract,
  lead:
    "A team's work by status, with agents on the board. Live cards say what each agent is doing, ask for your OK in place and show what failed or was handed over. Move cards by drag or keyboard, then open one to set its status and assignee and talk it through.",
  usage: `import { WorkBoard, moveWorkBoardTask } from "agentic-ds-kit";

export function Sprint({ columns, setColumns, tasks, people, me }) {
  return (
    <main className="layout-content">
      <WorkBoard
        title="Billing Q4"
        boardTitle="This week"
        columns={columns}           // { id, label, cardIds }[]: a task's column is its status
        tasks={tasks}               // { id, title, ..., agent?, approval?, handoff? }[]
        people={people}             // { id, name, initials?, avatarSrc? }[]
        currentUserId={me.id}
        onMove={(id, to, index) => setColumns(moveWorkBoardTask(columns, id, to, index))}
        onUpdate={(id, patch) => updateTask(id, patch)}         // { assigneeId }
        onComment={(id, body, parentId) => addComment(id, body, parentId)}
        onApproveTask={(id) => approve(id)}  // a waiting card's Approve
        onDenyTask={(id) => deny(id)}
        onRetryTask={(id) => retry(id)}      // a failed card's Retry
      />
    </main>
  );
}`,
};
