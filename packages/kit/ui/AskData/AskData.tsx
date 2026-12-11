"use client";

import { CircleCheck, TriangleAlert } from "lucide-react";
import { BarList } from "../BarList";
import { Card } from "../Card";
import { Chat } from "../Chat";
import type { ChatMessage } from "../Chat/Chat.types";
import { CodeSnippet } from "../CodeSnippet";
import { Tag } from "../Tag";
import { ICON_STROKE } from "../../lib/icon";
import { cx } from "../shared/cx";
import { nisthaAttr } from "../shared/inspect";
import { rowsMatchTotal, splitCode } from "./askData.logic";
import type { AskDataAnswer, AskDataProps } from "./AskData.types";
import styles from "./AskData.module.css";

export type {
  AskDataProps,
  AskDataAnswer,
  AskDataRow,
  AskDataTotal,
  AskDataMethod,
  AskDataQuery,
} from "./AskData.types";

const formatDefault = (value: number) => value.toLocaleString("en-US");

function AnswerCard({ answer }: { answer: AskDataAnswer }) {
  const format = answer.valueFormatter ?? formatDefault;
  const total = answer.total;
  const matches = total ? rowsMatchTotal(answer.rows, total.value) : true;
  const method = answer.method;
  return (
    <Card
      className={styles.answer}
      eyebrow={answer.eyebrow}
      title={answer.title}
      headingLevel={3}
      meta={answer.meta}
      source={answer.source}
      actions={answer.actions}
      onAsk={answer.onAsk}
      askLabel={answer.askLabel}
      stackFooter
    >
      <div className={styles.stack}>
        <p className={styles.figureRow}>
          <span className={styles.figure}>{answer.figure}</span>
          {answer.figureNote ? <span className={styles.figureNote}>{answer.figureNote}</span> : null}
        </p>
        <div className={styles.rows}>
          <BarList
            data={answer.rows}
            valueFormatter={answer.valueFormatter}
            label={answer.rowsLabel ?? answer.title}
          />
          {total ? (
            <p className={cx(styles.check, !matches && styles.checkWarning)}>
              {matches ? (
                <CircleCheck size={16} strokeWidth={ICON_STROKE} className={styles.checkIcon} aria-hidden="true" />
              ) : (
                <TriangleAlert size={16} strokeWidth={ICON_STROKE} className={styles.checkIcon} aria-hidden="true" />
              )}
              <span className={styles.checkLabel}>{matches ? total.label : (total.mismatchLabel ?? total.label)}</span>
              <span className={styles.checkValue}>{format(total.value)}</span>
            </p>
          ) : null}
        </div>
        {method ? (
          <div className={styles.method}>
            <h4 className={styles.methodHeading}>{method.heading}</h4>
            {method.text ? (
              <p className={styles.methodText}>
                {splitCode(method.text).map((run, index) =>
                  run.code ? (
                    <code key={index} className={styles.inlineCode}>
                      {run.text}
                    </code>
                  ) : (
                    run.text
                  ),
                )}
              </p>
            ) : null}
            {method.filters && method.filters.length > 0 ? (
              <div className={styles.filters}>
                {method.filtersLabel ? <span className={styles.filtersLabel}>{method.filtersLabel}</span> : null}
                <ul className={styles.filterList} aria-label={method.filtersLabel}>
                  {method.filters.map((filter) => (
                    <li key={filter}>
                      <Tag size="sm">{filter}</Tag>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {method.query ? (
              <CodeSnippet
                code={method.query.code}
                title={method.query.title}
                language={method.query.language}
                ariaLabel={method.query.title ? undefined : method.heading}
                wrap
              />
            ) : null}
          </div>
        ) : null}
      </div>
    </Card>
  );
}

/**
 * Block: one question about business data, answered in a Chat thread. The user's question, the
 * collapsed steps, the lead sentence, and an answer Card inside the assistant message (Chat's card
 * part): the figure, a BarList of the reasons with a check that they add up to the total, how it was
 * worked out (a sentence, filter Tags and the query in a CodeSnippet with Copy), the source, and
 * Ask / one or two footer actions. Send stays soft so the answer keeps the view's one primary. Chat runs
 * with readingColumn, headerTone brand and assistantMark.
 */
export function AskData({
  title,
  history,
  question,
  steps,
  lead,
  answer,
  className,
  ref,
  ...rest
}: AskDataProps) {
  const messages: ChatMessage[] = [
    ...(history ?? []),
    { id: "askdata-question", role: "user", content: question.content, timestamp: question.timestamp },
    {
      id: "askdata-answer",
      role: "assistant",
      content: lead,
      steps,
      parts: [{ type: "card", card: <AnswerCard answer={answer} /> }],
    },
  ];
  return (
    <Chat
      {...rest}
      {...nisthaAttr("askdata", rest)}
      ref={ref}
      className={cx(styles.root, className)}
      title={title}
      messages={messages}
      sendAppearance="soft"
      readingColumn
      headerTone="brand"
      assistantMark
    />
  );
}
