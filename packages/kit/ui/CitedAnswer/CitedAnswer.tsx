"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Bot, ChevronDown, CircleX, ExternalLink, Info, LoaderCircle } from "lucide-react";
import { ICON_STROKE } from "../../lib/icon";
import { AgentTrail, type AgentTrailStep } from "../AgentTrail";
import { Avatar, type AvatarTone } from "../Avatar";
import { BlurCrossfade } from "../BlurCrossfade";
import { Button } from "../Button";
import { HoverCard } from "../HoverCard";
import { ShimmerText } from "../ShimmerText";
import { Skeleton } from "../Skeleton";
import { cx } from "../shared/cx";
import { useKitLabels } from "../shared/labels";
import type { Citation, CitedAnswerProps, CitedAnswerTrail, CitedAnswerTrailSource } from "./CitedAnswer.types";
import styles from "./CitedAnswer.module.css";
import motion from "../shared/motion.module.css";
import glideStyles from "../shared/glide.module.css";
import { useGlide } from "../shared/glide";
import { nisthaAttr } from "../shared/inspect";
import { arrivalProps, useArrivals } from "../shared/useArrivals";

export type {
  CitedAnswerProps,
  Citation,
  CitedAnswerTrail,
  CitedAnswerTrailQuery,
  CitedAnswerTrailSource,
  CitedAnswerTrailStatus,
} from "./CitedAnswer.types";

/** The pill shows at most this many site icons. */
const MAX_FACES = 4;
/** Leaving a mark or row waits this long before the glow lets go, so moving to the next one glides. */
const LEAVE_GRACE_MS = 120;

/** The site a source came from: the host part of origin, else the href's host. */
function siteOf(citation: Citation | CitedAnswerTrailSource): string {
  const fromOrigin = ("origin" in citation ? citation.origin : undefined)?.split(/\s+·\s+|\//)[0]?.trim();
  if (fromOrigin) return fromOrigin;
  if (citation.href) {
    try {
      return new URL(citation.href).hostname;
    } catch {
      // Not an absolute URL; fall through to the title.
    }
  }
  return citation.title;
}

/** Letter tiles take one of these Avatar tones, so sites tell apart. Favicons keep their own image. */
const SITE_TONES: readonly AvatarTone[] = ["info", "success", "warning", "accent"];

/** A site's own tone, picked from its name so it stays the same on every render. */
function toneOf(site: string): AvatarTone {
  let hash = 0;
  for (const ch of site.trim().toLowerCase()) hash = (hash * 31 + (ch.codePointAt(0) ?? 0)) >>> 0;
  return SITE_TONES[hash % SITE_TONES.length];
}

/**
 * One tone per site, in order: its own tone, or the next one when that would match the letter tile
 * right before it, so neighbours never share a colour. A favicon breaks the row. Earlier sites never
 * change when later ones arrive.
 */
function siteTones(items: (Citation | CitedAnswerTrailSource)[]): Map<string, AvatarTone> {
  const tones = new Map<string, AvatarTone>();
  let previous: AvatarTone | null = null;
  for (const item of items) {
    const site = siteOf(item);
    if (tones.has(site)) {
      previous = item.favicon ? null : (tones.get(site) ?? null);
      continue;
    }
    let tone = toneOf(site);
    if (!item.favicon && tone === previous) tone = SITE_TONES[(SITE_TONES.indexOf(tone) + 1) % SITE_TONES.length];
    tones.set(site, tone);
    previous = item.favicon ? null : tone;
  }
  return tones;
}

/** A square site icon, or the site's first letter on a neutral tile. Decorative: the site is always said in text nearby. */
function SiteIcon({ citation, tone }: { citation: Citation | CitedAnswerTrailSource; tone?: AvatarTone }) {
  return (
    <span className={styles.siteIcon} aria-hidden="true">
      <Avatar size="xs" shape="square" tone={tone ?? toneOf(siteOf(citation))} name={siteOf(citation)} src={citation.favicon} />
    </span>
  );
}

/** The snippet with its cited words marked. quiet keeps the mark in place but without its tint. */
function Passage({ citation, className, quiet = false }: { citation: Citation; className?: string; quiet?: boolean }) {
  const { snippet, highlight } = citation;
  if (!snippet) return null;
  const at = highlight ? snippet.indexOf(highlight) : -1;
  if (!highlight || at < 0) return <span className={className}>{snippet}</span>;
  return (
    <span className={className}>
      {snippet.slice(0, at)}
      <mark className={cx(styles.cited, quiet && styles.citedQuiet)}>{highlight}</mark>
      {snippet.slice(at + highlight.length)}
    </span>
  );
}

/** The hover card body for one citation mark. */
function CitationCard({ citation, tone }: { citation: Citation; tone?: AvatarTone }) {
  return (
    <span className={cx(styles.card, citation.missing && styles.cardMissing)}>
      <span className={styles.cardSite}>
        <SiteIcon citation={citation} tone={tone} />
        <span className={styles.cardSiteName}>{siteOf(citation)}</span>
      </span>
      <span className={styles.cardTitle}>{citation.missing ? `Missing: ${citation.title}` : citation.title}</span>
      {citation.missing ? (
        <span className={styles.cardPassage}>{citation.missingReason ?? "Moved or removed after this answer was written."}</span>
      ) : (
        <Passage citation={citation} className={styles.cardPassage} />
      )}
    </span>
  );
}

/** One icon per site, in order. */
function uniqueSites<T extends Citation | CitedAnswerTrailSource>(items: T[]): T[] {
  const faces: T[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    const site = siteOf(item);
    if (seen.has(site)) continue;
    seen.add(site);
    faces.push(item);
  }
  return faces;
}

/**
 * How the answer was found: one AgentTrail step per query, then the read step with the pages as real
 * links. Open while it runs; when it turns done live it folds to the summary line. First load and
 * reduced motion stay still; only steps, pages and icons that arrive later rise in.
 */
function SearchTrail({ trail, readingText }: { trail: CitedAnswerTrail; readingText: string }) {
  const labels = useKitLabels();
  const panelId = `${useId().replace(/:/g, "")}-trail`;
  const done = trail.status === "done";
  const [open, setOpen] = useState(!done);
  const [seenStatus, setSeenStatus] = useState(trail.status);
  if (seenStatus !== trail.status) {
    setSeenStatus(trail.status);
    if (done) setOpen(false);
    else if (seenStatus === "done") setOpen(true);
  }

  // The pill counts what has run so far; the query and reading text live only in their steps.
  const summary = labels.webSearchSummary(trail.queries.length, trail.read.length);
  const runningQuery = trail.queries.find((query) => query.status === "running");
  // One line says what runs now; it changes per step, never per tick.
  const liveText = done ? summary : trail.status === "reading" ? readingText : runningQuery?.text ?? readingText;

  const steps: AgentTrailStep[] = trail.queries.map((query) => ({ id: `query-${query.id}`, label: query.text, status: query.status }));
  if (trail.status !== "searching" || trail.read.length > 0) {
    steps.push({
      id: "read",
      // While it reads the step says so; done, it names the count.
      label: trail.status === "reading" ? readingText : labels.sourceCount(trail.read.length),
      status: done ? "done" : trail.status === "reading" ? "running" : "pending",
    });
  }

  const sites = uniqueSites(trail.read);
  const tones = siteTones(sites);
  const faces = sites.slice(0, MAX_FACES);
  const arrivedFaces = useArrivals(faces.map((source) => source.id));
  const arrivedPages = useArrivals(trail.read.map((source) => source.id));

  return (
    <div className={styles.trail}>
      <button
        type="button"
        className={styles.toggle}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(!open)}
      >
        {faces.length ? (
          <span className={styles.faces} aria-hidden="true">
            {faces.map((source, index) => {
              const arrival: { "data-arrived"?: boolean; style?: CSSProperties } = arrivalProps(arrivedFaces, source.id);
              return (
                <span
                  key={source.id}
                  {...arrival}
                  className={cx(styles.face, arrival["data-arrived"] && motion.riseIn)}
                  style={{ ...arrival.style, "--cited-fan": index - (faces.length - 1) / 2 } as CSSProperties}
                >
                  <SiteIcon citation={source} tone={tones.get(siteOf(source))} />
                </span>
              );
            })}
          </span>
        ) : null}
        <BlurCrossfade contentKey={done ? "done" : `live|${summary}`} className={styles.trailLabel}>
          {done ? summary : <ShimmerText size="sm" className={styles.trailLive}>{summary}</ShimmerText>}
        </BlurCrossfade>
        <ChevronDown size={14} strokeWidth={ICON_STROKE} className={cx(styles.chevron, open && styles.chevronOpen)} aria-hidden="true" />
      </button>
      <span className={styles.srOnly} aria-live="polite">
        {liveText}
      </span>
      <div className={cx(styles.fold, motion.glide, open && motion.glideOpen)} inert={!open}>
        <div className={motion.glideInner}>
          <div id={panelId} className={styles.trailPanel}>
            <AgentTrail variant="list" header={false} title={summary} steps={steps} className={styles.trailSteps} />
            {trail.read.length ? (
              <ol className={styles.pages} aria-label={labels.sourceCount(trail.read.length)}>
                {trail.read.map((source) => (
                  <li
                    key={source.id}
                    className={cx(styles.page, arrivedPages.has(source.id) && motion.riseIn)}
                    {...arrivalProps(arrivedPages, source.id)}
                  >
                    <SiteIcon citation={source} tone={tones.get(siteOf(source))} />
                    <a className={cx(styles.pageLink, styles.link)} href={source.href} target="_blank" rel="noreferrer">
                      <span className={styles.pageTitle}>{source.title}</span>
                      <span className={styles.srOnly}> (opens in a new tab)</span>
                    </a>
                    <span className={styles.pageSite}>{siteOf(source)}</span>
                  </li>
                ))}
              </ol>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

/** An assistant reply with inline citation marks and a source list. Chat stays the thread shell. */
export function CitedAnswer({
  content,
  citations,
  author = "Assistant",
  time,
  openSources,
  onOpenSourcesChange,
  onCitationClick,
  loading = false,
  loadingText = "Reading sources…",
  error,
  onRetry,
  emptyText = "No sources. Check before you act on this.",
  trail,
  className,
  ref,
  ...rest
}: CitedAnswerProps) {
  const labels = useKitLabels();
  const base = useId().replace(/:/g, "");
  const listId = `${base}-sources`;
  const missingCount = citations.filter((citation) => citation.missing).length;
  // A missing source opens the list on first render, so the warning is never one click away.
  const [innerOpen, setInnerOpen] = useState(() => missingCount > 0);
  const [highlight, setHighlight] = useState<string | null>(null);
  // The citation being pointed at or focused, as a mark or as a row: both glow together.
  const [active, setActiveNow] = useState<string | null>(null);
  const leaveTimer = useRef<number | null>(null);
  const open = openSources ?? innerOpen;
  const listWrapRef = useRef<HTMLDivElement>(null);
  const glideRef = useRef<HTMLSpanElement>(null);
  // One fill glides between source rows: it follows the row under the pointer, and otherwise sits on
  // the row whose mark is pointed at or focused, then on the clicked row. Closed (inert), it hides.
  useGlide({
    containerRef: listWrapRef,
    layerRef: glideRef,
    follow: `.${styles.source}`,
    target: () => {
      const id = active ?? highlight;
      return id ? document.getElementById(`${base}-cite-${id}`) : null;
    },
  });
  const byId = new Map(citations.map((citation) => [citation.id, citation]));

  // One icon per site, in citation order.
  const citedSites = uniqueSites(citations);
  const citedTones = siteTones(citedSites);
  const shownFaces = citedSites.slice(0, MAX_FACES);

  function setOpen(next: boolean) {
    if (openSources === undefined) setInnerOpen(next);
    onOpenSourcesChange?.(next);
  }

  function cite(id: string) {
    setOpen(true);
    setHighlight(null);
    window.requestAnimationFrame(() => setHighlight(id));
    onCitationClick?.(id);
  }

  function setActive(id: string) {
    if (leaveTimer.current != null) window.clearTimeout(leaveTimer.current);
    leaveTimer.current = null;
    setActiveNow(id);
  }

  function leave(id: string) {
    if (leaveTimer.current != null) window.clearTimeout(leaveTimer.current);
    leaveTimer.current = window.setTimeout(() => {
      leaveTimer.current = null;
      setActiveNow((current) => (current === id ? null : current));
    }, LEAVE_GRACE_MS);
  }

  useEffect(
    () => () => {
      if (leaveTimer.current != null) window.clearTimeout(leaveTimer.current);
    },
    [],
  );

  // Split "text[1] more[2]" into text and citation marks.
  const parts: ReactNode[] = [];
  const pattern = /\[(\w+)\]/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(content))) {
    if (match.index > last) parts.push(content.slice(last, match.index));
    const id = match[1];
    const source = byId.get(id);
    const mark = (
      <button
        type="button"
        className={cx(styles.mark, source?.missing && styles.markMissing, active === id && styles.markActive)}
        aria-label={source ? `Source ${id}: ${source.missing ? `missing, ${source.title}` : source.title}` : `Source ${id}`}
        onPointerEnter={() => setActive(id)}
        onPointerLeave={() => leave(id)}
        onFocus={() => setActive(id)}
        onBlur={() => leave(id)}
        onClick={() => {
          cite(id);
          window.requestAnimationFrame(() => document.getElementById(`${base}-cite-${id}`)?.focus());
        }}
      >
        [{id}]
        {source?.missing ? <span aria-hidden="true"> missing</span> : null}
      </button>
    );
    parts.push(
      source ? (
        <HoverCard key={`${id}-${match.index}`} content={<CitationCard citation={source} tone={citedTones.get(siteOf(source))} />}>
          {mark}
        </HoverCard>
      ) : (
        <span key={`${id}-${match.index}`}>{mark}</span>
      ),
    );
    last = match.index + match[0].length;
  }
  if (last < content.length) parts.push(content.slice(last));

  return (
    <article {...rest} {...nisthaAttr("citedanswer", rest)} ref={ref} className={cx(styles.answer, className)} aria-busy={loading || undefined}>
      <header className={styles.header}>
        <span className={styles.authorIcon} aria-hidden="true">
          <Bot size={14} strokeWidth={ICON_STROKE} />
        </span>
        <span className={styles.author}>{author}</span>
        {time ? <span className={styles.time}>· {time}</span> : null}
      </header>

      {trail ? <SearchTrail trail={trail} readingText={loadingText} /> : null}

      {loading ? (
        <div className={styles.loading}>
          <p className={styles.loadingLine}>
            <LoaderCircle size={14} strokeWidth={ICON_STROKE} className={styles.spin} aria-hidden="true" />
            <ShimmerText size="sm">{loadingText}</ShimmerText>
          </p>
          <Skeleton width="92%" size="sm" />
          <Skeleton width="80%" size="sm" />
          <Skeleton width="55%" size="sm" />
        </div>
      ) : error ? (
        <div className={styles.error} role="alert">
          <CircleX size={16} strokeWidth={ICON_STROKE} aria-hidden="true" />
          <span className={styles.errorText}>{error}</span>
          {onRetry ? (
            <Button size="sm" appearance="outline" mode="neutral" iconStart="RotateCcw" onClick={onRetry}>
              Retry
            </Button>
          ) : null}
        </div>
      ) : (
        <>
          <p className={styles.content}>{parts}</p>
          {citations.length ? (
            <div className={styles.sources}>
              {/* With a trail its summary line already counts the sources; marks still open the list. */}
              {trail ? null : (
                <button type="button" className={styles.toggle} aria-expanded={open} aria-controls={listId} onClick={() => setOpen(!open)}>
                  <span className={styles.faces} aria-hidden="true">
                    {shownFaces.map((citation, index) => (
                      <span
                        key={citation.id}
                        className={styles.face}
                        style={{ "--cited-fan": index - (shownFaces.length - 1) / 2 } as CSSProperties}
                      >
                        <SiteIcon citation={citation} tone={citedTones.get(siteOf(citation))} />
                      </span>
                    ))}
                  </span>
                  {labels.sourceCount(citations.length)}
                  {missingCount > 0 ? ` · ${labels.missingSourceCount(missingCount)}` : null}
                  <ChevronDown size={14} strokeWidth={ICON_STROKE} className={cx(styles.chevron, open && styles.chevronOpen)} aria-hidden="true" />
                </button>
              )}
              <div className={cx(styles.fold, motion.glide, open && motion.glideOpen)} inert={!open}>
                <div className={motion.glideInner}>
                  <div ref={listWrapRef} className={styles.listWrap}>
                    <span ref={glideRef} className={cx(glideStyles.layer, styles.glide)} aria-hidden="true" />
                    <ol id={listId} className={cx(styles.list, open && styles.listOpen)}>
                      {citations.map((citation: Citation, index) => (
                        <li
                          key={citation.id}
                          id={`${base}-cite-${citation.id}`}
                          tabIndex={-1}
                          className={cx(
                            styles.source,
                            citation.missing && styles.missing,
                            highlight === citation.id && styles.highlight,
                            active === citation.id && styles.sourceActive,
                          )}
                          style={{ "--cited-row": index } as CSSProperties}
                          onPointerEnter={() => setActive(citation.id)}
                          onPointerLeave={() => leave(citation.id)}
                        >
                          <span className={styles.number}>[{citation.id}]</span>
                          <div className={styles.sourceBody}>
                            {citation.missing ? (
                              <>
                                <span className={cx(styles.title, styles.missingTitle)}>
                                  <CircleX size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
                                  Missing: {citation.title}
                                </span>
                                <span className={styles.snippet}>{citation.missingReason ?? "Moved or removed after this answer was written."}</span>
                              </>
                            ) : (
                              <>
                                {citation.href ? (
                                  <a className={cx(styles.title, styles.link)} href={citation.href} target="_blank" rel="noreferrer">
                                    {citation.title}
                                    <ExternalLink size={12} strokeWidth={ICON_STROKE} aria-hidden="true" />
                                    <span className={styles.srOnly}> (opens in a new tab)</span>
                                  </a>
                                ) : (
                                  <span className={styles.title}>{citation.title}</span>
                                )}
                                {citation.origin ? <span className={styles.origin}>{citation.origin}</span> : null}
                                {/* Only the lit or clicked row tints its cited words, so the list never shouts. */}
                                <Passage
                                  citation={citation}
                                  className={styles.snippet}
                                  quiet={active !== citation.id && highlight !== citation.id}
                                />
                              </>
                            )}
                          </div>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              </div>
            </div>
          ) : emptyText ? (
            <p className={styles.empty}>
              <Info size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
              {emptyText}
            </p>
          ) : null}
        </>
      )}
    </article>
  );
}
