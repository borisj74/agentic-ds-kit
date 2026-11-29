"use client";

import { useId, useState } from "react";
import {
  Alert,
  AvatarGroup,
  Badge,
  Button,
  Card,
  ChangeReview,
  ChangeSummary,
  Checkbox,
  CommentThread,
  DoneCheck,
  Field,
  Input,
  InvoiceDocument,
  MultiSelect,
  PlanReview,
  RunDetail,
  RunHandoffsScreen,
  Select,
  Table,
  Textarea,
  ProgressSteps,
  type AgentPlanStep,
  type ChangeReviewComment,
  type ChangeReviewFile,
  type ChatMessage,
} from "agentic-ds-kit";
import {
  AGENTS,
  BRANCH_OPTIONS,
  CHANGE_COMMENTS,
  CHANGE_FILES,
  CHANGE_SUMMARY,
  DEPLOY_CHANGES,
  DEPLOY_CHECKS,
  HANDOFFS,
  HANDOFF_RUN,
  INVOICE,
  PLAN_CHANGES,
  PLAN_STEPS,
  PR_CHECKS,
  PR_COMMENTS,
  PR_DESCRIPTION,
  REVIEWER,
  REVIEWER_OPTIONS,
  RUN,
  RUN_DETAIL,
  RUN_MESSAGES,
  RUN_STEPS,
  RUN_TRACE,
  RUN_TREE,
  SHIPPED_CHANGES,
  SHIPPED_STEPS,
  USER,
  WORKSPACE,
} from "@/lib/showcase/billing-fix";
import { NorthwindShell } from "./NorthwindShell";
import styles from "./showcase.module.css";

type StepProps = { onNext: () => void };

const RUN_CRUMBS = [{ label: "Runs", href: "#" }, { label: RUN.title }];

/* 1 · Plan review */
function PlanReviewStep({ onNext }: StepProps) {
  const [steps, setSteps] = useState<AgentPlanStep[]>(PLAN_STEPS);
  return (
    <NorthwindShell
      active="runs"
      label={`Plan: ${RUN.title}`}
      title={RUN.title}
      subtitle={`Planner · ${RUN.repo} · waiting for your OK`}
      breadcrumbs={RUN_CRUMBS}
    >
      <PlanReview
        title={`Run this plan to fix ${INVOICE.number}?`}
        planTitle="Round invoice totals once, not per line"
        agent="Planner"
        target={RUN.repo}
        steps={steps}
        onStepsChange={setSteps}
        changes={PLAN_CHANGES}
        changesPeriod="Expected after the run"
        defaultAutonomy="risk"
        onApprove={onNext}
        onRequestChanges={() => undefined}
        onReject={() => undefined}
      />
    </NorthwindShell>
  );
}

/* 2 · Run in progress */
function RunInProgressStep() {
  const [messages, setMessages] = useState<ChatMessage[]>(RUN_MESSAGES);
  return (
    <NorthwindShell
      active="runs"
      label={`Run: ${RUN.title}`}
      title={RUN.title}
      subtitle={`Running · 4 of 8 steps done · 1 failed · ${RUN.branch}`}
      breadcrumbs={RUN_CRUMBS}
    >
      <RunDetail
        title="Run detail"
        run={RUN_DETAIL}
        steps={RUN_STEPS}
        agents={RUN_TREE}
        trace={RUN_TRACE}
        defaultSelectedStepId="s4"
        messages={messages}
        onSend={(text) =>
          setMessages((list) => [
            ...list,
            { id: `u${list.length}`, role: "user", content: text },
            { id: `a${list.length}`, role: "assistant", content: "Noted. I'll check that before the preview deploys." },
          ])
        }
        onPause={() => undefined}
        onStop={() => undefined}
        onRetry={() => undefined}
      />
    </NorthwindShell>
  );
}

/* 3 · Approval required: the kit screen, as is. */
function ApprovalStep({ onNext }: StepProps) {
  return (
    <RunHandoffsScreen
      run={HANDOFF_RUN}
      agents={AGENTS}
      handoffs={HANDOFFS}
      onApprove={onNext}
      onReject={() => undefined}
      onStop={() => undefined}
      onNavigate={() => undefined}
      workspace={WORKSPACE}
      user={USER}
    />
  );
}

/* 4 · Review deployment */
function ReviewDeploymentStep({ onNext }: StepProps) {
  return (
    <NorthwindShell
      active="review"
      label={`Review deployment: ${RUN.title}`}
      title="Review the preview deploy"
      subtitle={`Vercel preview of ${RUN.branch} · ready at 14:09`}
      breadcrumbs={[...RUN_CRUMBS.slice(0, 1), { label: RUN.title, href: "#" }, { label: "Preview" }]}
    >
      <div className="layout-split layout-split--primary">
        <InvoiceDocument
          number={INVOICE.number}
          status="draft"
          from={INVOICE.issuer}
          to={INVOICE.customer}
          issuedOn={INVOICE.issuedOn}
          dueOn={INVOICE.dueOn}
          period={INVOICE.period}
          lines={INVOICE.lines}
          subtotal={INVOICE.subtotal}
          total={INVOICE.after}
          footnote={`Regenerated on the preview. Was ${INVOICE.before} with per-line rounding.`}
        />
        <div className={styles.stack}>
          <DoneCheck title="Preview is ready for review" criteria={DEPLOY_CHECKS} checkedAt="Checked 14:09" onAccept={onNext} onSendBack={() => undefined} />
          <ChangeSummary title="What the preview changes" period="main → preview" items={DEPLOY_CHANGES} />
        </div>
      </div>
    </NorthwindShell>
  );
}

/* 5 · Change review */
function ChangeReviewStep({ onNext }: StepProps) {
  const [files, setFiles] = useState<ChangeReviewFile[]>(CHANGE_FILES);
  const [comments, setComments] = useState<ChangeReviewComment[]>(CHANGE_COMMENTS);
  function verdict(id: string, next: "accepted" | "rejected") {
    setFiles((list) => list.map((file) => (file.id === id ? { ...file, verdict: file.verdict === next ? "pending" : next, reviewed: true } : file)));
  }
  return (
    <NorthwindShell
      active="review"
      label={`Change review: ${RUN.title}`}
      title="Review the change"
      subtitle={`${RUN.branch} → ${RUN.base} · 3 files`}
      breadcrumbs={[...RUN_CRUMBS.slice(0, 1), { label: RUN.title, href: "#" }, { label: "Changes" }]}
    >
      <ChangeReview
        title={`Apply the rounding fix to ${RUN.repo}?`}
        agent="Coder"
        files={files}
        summary={CHANGE_SUMMARY}
        summaryPeriod={`${RUN.base} → ${RUN.branch}`}
        comments={comments}
        currentUserId={USER.id}
        onReviewedChange={(id, reviewed) => setFiles((list) => list.map((file) => (file.id === id ? { ...file, reviewed } : file)))}
        onAccept={(id) => verdict(id, "accepted")}
        onReject={(id) => verdict(id, "rejected")}
        onAcceptAll={onNext}
        onComment={(fileId, body, { line, parentId }) =>
          setComments((list) => [
            ...list,
            { id: `c${list.length + 1}`, fileId, line, parentId, author: { id: USER.id, name: USER.name, initials: USER.initials }, createdAt: "now", body },
          ])
        }
        onEditComment={(id, body) => setComments((list) => list.map((c) => (c.id === id ? { ...c, body, edited: true } : c)))}
        onDeleteComment={(id) => setComments((list) => list.filter((c) => c.id !== id && c.parentId !== id))}
      />
    </NorthwindShell>
  );
}

/* 6 · Create pull request */
function CreatePullRequestStep({ onNext }: StepProps) {
  const id = useId();
  const [title, setTitle] = useState(RUN.prTitle);
  const [body, setBody] = useState(PR_DESCRIPTION);
  const [base, setBase] = useState<string>(RUN.base);
  const [reviewers, setReviewers] = useState<string[]>([REVIEWER.id]);
  const [draft, setDraft] = useState(false);
  return (
    <NorthwindShell
      active="runs"
      label={`Create pull request: ${RUN.title}`}
      title="Open a pull request"
      subtitle={`${RUN.repo} · ${RUN.branch}`}
      breadcrumbs={[...RUN_CRUMBS.slice(0, 1), { label: RUN.title, href: "#" }, { label: "Pull request" }]}
    >
      <div className="layout-split layout-split--primary">
        <Card title="Pull request" description="The Coder drafted the title and description from the run.">
          <form
            className={styles.form}
            onSubmit={(event) => {
              event.preventDefault();
              onNext();
            }}
          >
            <Field label="Title" htmlFor={`${id}-title`} required>
              <Input id={`${id}-title`} value={title} onChange={setTitle} />
            </Field>
            <Field label="Description" htmlFor={`${id}-body`} hint="Markdown. Links to the preview and the invoice stay in.">
              <Textarea id={`${id}-body`} rows={8} value={body} onChange={setBody} />
            </Field>
            <div className={styles.fieldRow}>
              <Field label="Merge into" htmlFor={`${id}-base`}>
                <Select id={`${id}-base`} options={BRANCH_OPTIONS} value={base} onChange={(value) => setBase(String(value))} />
              </Field>
              <Field label="Reviewers" htmlFor={`${id}-reviewers`}>
                <MultiSelect id={`${id}-reviewers`} options={REVIEWER_OPTIONS} value={reviewers} onChange={setReviewers} placeholder="Add reviewers" />
              </Field>
            </div>
            <Checkbox id={`${id}-draft`} label="Open as a draft" checked={draft} onChange={setDraft} />
            <div className={styles.formActions}>
              <Button type="submit" iconStart="GitPullRequest">
                Create pull request
              </Button>
            </div>
          </form>
        </Card>
        <ChangeSummary title="In this pull request" period={`${RUN.base} → ${RUN.branch}`} items={CHANGE_SUMMARY} />
      </div>
    </NorthwindShell>
  );
}

/* 7 · PR overview */
function PullRequestStep({ onNext }: StepProps) {
  const [comments, setComments] = useState(PR_COMMENTS);
  const [draft, setDraft] = useState("");
  const checkRows = PR_CHECKS.map((check) => ({
    name: check.name,
    detail: check.detail,
    state: (
      <Badge tone="success" icon="CircleCheck" size="sm">
        Passed
      </Badge>
    ),
  }));
  return (
    <NorthwindShell
      active="runs"
      label={`Pull request #${RUN.pr}`}
      title={RUN.prTitle}
      eyebrow={`Pull request #${RUN.pr}`}
      subtitle={
        <span className={styles.inline}>
          <Badge tone="success" icon="GitPullRequest" size="sm">
            Open
          </Badge>
          <span>
            Coder wants to merge 1 commit into <code>{RUN.base}</code>
          </span>
        </span>
      }
      breadcrumbs={[{ label: RUN.repo, href: "#" }, { label: "Pull requests", href: "#" }, { label: `#${RUN.pr}` }]}
      actions={
        <Button iconStart="GitMerge" onClick={onNext}>
          Merge pull request
        </Button>
      }
    >
      <div className="layout-split layout-split--primary">
        <div className={styles.stack}>
          <Card title="Checks" description={`${PR_CHECKS.length} of ${PR_CHECKS.length} passed`}>
            <Table
              caption={`Checks on pull request #${RUN.pr}`}
              columns={[
                { key: "name", header: "Check", emphasis: true },
                { key: "detail", header: "Detail" },
                { key: "state", header: "State" },
              ]}
              rows={checkRows}
              stack
            />
          </Card>
          <CommentThread
            title="Conversation"
            comments={comments}
            currentUserId={USER.id}
            members={[REVIEWER, { id: USER.id, name: USER.name, initials: USER.initials }]}
            value={draft}
            onValueChange={setDraft}
            onSubmit={() => {
              const body = draft.trim();
              if (!body) return;
              setComments((list) => [
                ...list,
                { id: `r${list.length + 1}`, author: { id: USER.id, name: USER.name, initials: USER.initials }, createdAt: "now", body },
              ]);
              setDraft("");
            }}
            submitAppearance="soft"
          />
        </div>
        <div className={styles.stack}>
          <Card title="Reviewers" size="sm">
            <div className={styles.inline}>
              <AvatarGroup items={[{ name: REVIEWER.name, initials: REVIEWER.initials }]} ariaLabel="Reviewers: Priya Shah" />
              <span>{REVIEWER.name}</span>
              <Badge tone="success" icon="Check" size="sm">
                Approved
              </Badge>
            </div>
          </Card>
          <ChangeSummary title="Changes" period={`${RUN.base} → ${RUN.branch}`} items={CHANGE_SUMMARY} />
        </div>
      </div>
    </NorthwindShell>
  );
}

/* 8 · Published */
function PublishedStep() {
  return (
    <NorthwindShell
      active="runs"
      label={`Published: ${RUN.title}`}
      title={RUN.title}
      subtitle={`Done · PR #${RUN.pr} merged · live 14:13`}
      breadcrumbs={RUN_CRUMBS}
    >
      <Alert variant="success" title="The billing fix is live">
        {`Invoice totals now round once. ${INVOICE.number} bills ${INVOICE.after}, and the changelog is published.`}
      </Alert>
      <div className="layout-split">
        <ChangeSummary title="What moved" period="Since the request" items={SHIPPED_CHANGES} />
        <Card title="How it shipped" description={`11 minutes, ${RUN.id}`}>
          <ProgressSteps ariaLabel="How the billing fix shipped" orientation="vertical" size="sm" steps={SHIPPED_STEPS} current={SHIPPED_STEPS.length} />
        </Card>
      </div>
    </NorthwindShell>
  );
}

/** One step of the flow, by index. Primary buttons call onNext. */
export function ShowcaseStepView({ index, onNext }: { index: number; onNext: () => void }) {
  switch (index) {
    case 0:
      return <PlanReviewStep onNext={onNext} />;
    case 1:
      return <RunInProgressStep />;
    case 2:
      return <ApprovalStep onNext={onNext} />;
    case 3:
      return <ReviewDeploymentStep onNext={onNext} />;
    case 4:
      return <ChangeReviewStep onNext={onNext} />;
    case 5:
      return <CreatePullRequestStep onNext={onNext} />;
    case 6:
      return <PullRequestStep onNext={onNext} />;
    default:
      return <PublishedStep />;
  }
}
