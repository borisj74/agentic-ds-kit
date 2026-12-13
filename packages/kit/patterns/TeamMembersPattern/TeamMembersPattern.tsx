"use client";

import { useId, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { Users } from "lucide-react";
import { AlertDialog } from "../../ui/AlertDialog";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/Card";
import { Drawer } from "../../ui/Drawer";
import { DropdownMenu } from "../../ui/DropdownMenu";
import { Empty } from "../../ui/Empty";
import { Field } from "../../ui/Field";
import { Input } from "../../ui/Input";
import { ListView, type ListViewGroup, type ListViewItem } from "../../ui/ListView";
import { Meter } from "../../ui/Meter";
import { PageHeader } from "../../ui/PageHeader";
import { SegmentedControl } from "../../ui/SegmentedControl";
import { Select } from "../../ui/Select";
import { Skeleton } from "../../ui/Skeleton";
import { Textarea } from "../../ui/Textarea";
import { SettingsPattern, type SettingsSection } from "../SettingsPattern";
import {
  ASSIGNABLE_ROLES,
  DEFAULT_SELECTED,
  JUST_YOU,
  PAGE,
  PEOPLE,
  ROLES,
  SEATS,
  STATUS_BADGE,
  type TeamPerson,
  type TeamRole,
} from "./team-members-data";
import "./TeamMembersPattern.css";

export type TeamMembersState = "ready" | "just-you" | "loading";
export type TeamMembersOrder = "role" | "name";

export interface TeamMembersPatternProps {
  /** ready (members by role), just-you (an outlined Empty and the roles at a glance) or loading. Default ready. */
  state?: TeamMembersState;
  /** The people and invites. Defaults to the Northwind example (or the owner alone in just-you). */
  people?: TeamPerson[];
  /** Settings section (controlled). Team shows this page; the other sections are the settings pattern's own. */
  section?: SettingsSection | null;
  onSectionChange?: (section: SettingsSection | null) => void;
  /** Gives each settings nav row a URL. */
  sectionHref?: (section: SettingsSection) => string;
  /** Where Back to app goes. Default "/". */
  appHref?: string;
  /** Page-level actions before Invite people, e.g. Ask (outline neutral, sm wide and lg narrow). */
  headerActions?: ReactNode;
  /** By role (grouped, default) or A–Z. */
  defaultOrder?: TeamMembersOrder;
  /** Rows selected on first render (wide only). Default Tomás Reyes in the example. */
  defaultSelected?: string[];
  /** Invite Drawer open (controlled). */
  inviteOpen?: boolean;
  /** Invite Drawer open on first render (uncontrolled). */
  defaultInviteOpen?: boolean;
  onInviteOpenChange?: (open: boolean) => void;
  /** A person whose Remove AlertDialog starts open. */
  defaultRemoveId?: string;
  onInvite?: (emails: string[], role: TeamRole, message: string) => void;
  onMoveToRole?: (ids: string[], role: TeamRole) => void;
  onRemove?: (ids: string[]) => void;
  /** Row menu: copy-email, role (Change role), resend, copy-link, revoke. Remove goes through onRemove. */
  onMemberAction?: (id: string, action: string) => void;
  onAddSeats?: () => void;
  onCopyInviteLink?: () => void;
}

/* Narrow = below --grid-breakpoint-md, read at runtime (64rem fallback), as in the settings pattern. */
function narrowQuery(): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue("--grid-breakpoint-md").trim();
  return `(width < ${value || "64rem"})`;
}

function subscribe(onChange: () => void) {
  const query = window.matchMedia(narrowQuery());
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function useNarrow(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia(narrowQuery()).matches, () => false);
}

const isInvite = (person: TeamPerson) => person.status === "invited" || person.status === "expired";
const nameOf = (person: TeamPerson) => person.name ?? person.email;
const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

/** The row menu: members can have their email copied, their role changed or be removed; invites resend, copy link or revoke. */
function actionsFor(person: TeamPerson): NonNullable<ListViewItem["actions"]> {
  if (isInvite(person)) {
    return [
      { id: "resend", label: "Resend invite", icon: "Send" },
      { id: "copy-link", label: "Copy invite link", icon: "Link" },
      { id: "revoke", label: "Revoke invite", icon: "X", danger: true },
    ];
  }
  return [
    { id: "copy-email", label: "Copy email", icon: "Copy" },
    { id: "role", label: "Change role", icon: "Pencil", disabled: person.role === "owner" },
    { id: "remove", label: "Remove from workspace", icon: "UserMinus", danger: true, disabled: person.role === "owner" },
  ];
}

/** Narrow: the time sits over the Badge (value), so the name and email keep the row's width. */
function rowOf(person: TeamPerson, grouped: boolean, narrow = false): ListViewItem {
  const badge = STATUS_BADGE[person.status];
  return {
    id: person.id,
    // An invite has no name yet: a Mail icon, its email and who sent it.
    ...(isInvite(person)
      ? { icon: "Mail" as const, primary: person.email, secondary: person.invitedBy }
      : { name: person.name, primary: person.you ? `${person.name} (you)` : nameOf(person), secondary: person.email }),
    badge: badge.label,
    badgeTone: badge.tone,
    ...(narrow ? { value: person.when } : { meta: person.when }),
    group: grouped ? person.role : undefined,
    actions: actionsFor(person),
  };
}

/** Group headers: the role, how many people (and invites), and one plain line on what the role can do. */
function groupsOf(people: TeamPerson[], roles = ROLES): ListViewGroup[] {
  return roles.map((role) => {
    const inRole = people.filter((person) => person.role === role.id);
    const invites = inRole.filter(isInvite).length;
    const members = inRole.length - invites;
    const count = invites ? `${members} · ${plural(invites, "invite")}` : `${members}`;
    return { id: role.id, label: role.group, description: `${count} · ${role.can}` };
  });
}

/**
 * Team page for one workspace, inside the settings pattern's shell (Team marked current): seats left with a
 * Meter and Add seats, search and By role / A–Z, then everyone in a kit ListView grouped by role, each group
 * saying what the role can do. Invites sit in their role with who sent them and when they run out. Wide: select
 * rows (or a whole group) for Move to role and Remove. Narrow: Invite people moves under the seats and the rows
 * lose their checkboxes. Just you: an outlined Empty with Invite people, then the roles at a glance.
 */
export function TeamMembersPattern({
  state = "ready",
  people: peopleProp,
  section,
  onSectionChange,
  sectionHref,
  appHref = "/",
  headerActions,
  defaultOrder = "role",
  defaultSelected = DEFAULT_SELECTED,
  inviteOpen,
  defaultInviteOpen = false,
  onInviteOpenChange,
  defaultRemoveId,
  onInvite,
  onMoveToRole,
  onRemove,
  onMemberAction,
  onAddSeats,
  onCopyInviteLink,
}: TeamMembersPatternProps) {
  const uid = useId();
  const narrow = useNarrow();
  const [ownSection, setOwnSection] = useState<SettingsSection | null>("team");
  const current = section !== undefined ? section : ownSection;
  const [people, setPeople] = useState<TeamPerson[]>(peopleProp ?? (state === "just-you" ? JUST_YOU : PEOPLE));
  const [query, setQuery] = useState("");
  const [order, setOrder] = useState<TeamMembersOrder>(defaultOrder);
  const [selected, setSelected] = useState<string[]>(defaultSelected);
  const [showAll, setShowAll] = useState(false);
  const [removing, setRemoving] = useState<string[]>(defaultRemoveId ? [defaultRemoveId] : []);
  const [ownInvite, setOwnInvite] = useState(defaultInviteOpen);
  const [inviteRole, setInviteRole] = useState<TeamRole>("member");
  const invite = inviteOpen ?? ownInvite;

  function goSection(next: SettingsSection | null) {
    setOwnSection(next);
    onSectionChange?.(next);
  }

  function setInvite(open: boolean) {
    setOwnInvite(open);
    onInviteOpenChange?.(open);
  }

  // Seats: everyone and every invite not yet revoked holds one.
  const used = people.length;
  const invites = people.filter(isInvite).length;
  const members = used - invites;
  const free = Math.max(SEATS.limit - used, 0);
  const justYou = state === "just-you";

  const needle = query.trim().toLowerCase();
  const visible = people.filter(
    (person) => (showAll || !person.more || needle) && `${person.name ?? ""} ${person.email}`.toLowerCase().includes(needle),
  );
  const hidden = needle || showAll ? [] : people.filter((person) => person.more);
  const byName = [...visible].sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
  const selectedIds = selected.filter((id) => people.some((person) => person.id === id && person.role !== "owner"));

  function onAction(id: string, action: string) {
    if (action === "remove") {
      setRemoving([id]);
      return;
    }
    if (action === "revoke") setPeople((list) => list.filter((person) => person.id !== id));
    onMemberAction?.(id, action);
  }

  function moveTo(role: string) {
    const target = role as TeamRole;
    setPeople((list) => list.map((person) => (selectedIds.includes(person.id) ? { ...person, role: target } : person)));
    onMoveToRole?.(selectedIds, target);
    setSelected([]);
  }

  function confirmRemove() {
    const ids = removing;
    setPeople((list) => list.filter((person) => !ids.includes(person.id)));
    setSelected((list) => list.filter((id) => !ids.includes(id)));
    setRemoving([]);
    onRemove?.(ids);
  }

  function submitInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const emails = String(data.get("emails") ?? "")
      .split(",")
      .map((email) => email.trim())
      .filter(Boolean);
    const message = String(data.get("message") ?? "");
    setPeople((list) => [
      ...list,
      ...emails.map((email, index) => ({
        id: `invite-${Date.now()}-${index}`,
        email,
        role: inviteRole,
        status: "invited" as const,
        when: "Sent just now",
        invitedBy: "Invited by you · expires in 7 days",
      })),
    ]);
    onInvite?.(emails, inviteRole, message);
    setInvite(false);
  }

  const inviteButton = (
    <Button iconStart="Plus" size={narrow ? "lg" : "md"} onClick={() => setInvite(true)}>
      Invite people
    </Button>
  );

  const scope = (
    <>
      <Users aria-hidden="true" />
      {narrow || justYou
        ? `Workspace setting · ${PAGE.editors}`
        : `${PAGE.scope.replace("{members}", String(used))} · ${PAGE.editors}`}
    </>
  );

  const seats =
    state === "loading" ? (
      <div className="team-members-pattern__seats">
        <Skeleton lines={2} width="var(--layout-sidebar)" label="Loading seats" />
      </div>
    ) : (
      <div className={`team-members-pattern__seats${narrow ? " team-members-pattern__seats--narrow" : ""}`}>
        <div className="team-members-pattern__seats-text">
          <h2 className="team-members-pattern__seats-left">{plural(free, "seat")} left</h2>
          <p className="team-members-pattern__caption">{`${used} of ${SEATS.limit} on ${SEATS.plan} · ${SEATS.extra}`}</p>
        </div>
        <div className="team-members-pattern__meter">
          <Meter value={Math.round((used / SEATS.limit) * 100)} label={`${used} of ${SEATS.limit} seats used`} />
          <p className="team-members-pattern__caption">
            {`${plural(members, "member")} · ${plural(invites, "pending invite")} · ${free} free`}
          </p>
        </div>
        {narrow ? (
          <div className="team-members-pattern__seat-actions">
            {inviteButton}
            <Button appearance="outline" mode="neutral" size="lg" onClick={onAddSeats}>
              Add seats
            </Button>
          </div>
        ) : (
          <Button appearance="outline" mode="neutral" size="sm" onClick={onAddSeats}>
            Add seats
          </Button>
        )}
      </div>
    );

  const search = (
    <Input
      id={`${uid}-search`}
      type="search"
      size={narrow ? "lg" : "md"}
      iconStart="Search"
      placeholder={PAGE.search}
      ariaLabel="Search people"
      value={query}
      onChange={setQuery}
    />
  );
  const orderControl = (
    <SegmentedControl
      ariaLabel="Order"
      size="md"
      items={[
        { value: "role", label: "By role" },
        { value: "name", label: "A–Z" },
      ]}
      value={order}
      onChange={(next) => setOrder(next as TeamMembersOrder)}
    />
  );

  // Wide: the owner sits in its own list on top (never selectable), everyone else in a selectable list.
  const owners = visible.filter((person) => person.role === "owner");
  const others = (order === "name" ? byName : visible).filter((person) => person.role !== "owner");
  const grouped = order === "role";
  const empty = { title: "No one matches", description: "Try another name or email." };

  const lists = narrow ? (
    <ListView
      label="People"
      size="md"
      flush
      truncate="both"
      items={(grouped ? visible : byName).map((person) => rowOf(person, grouped, true))}
      groups={grouped ? groupsOf(people) : undefined}
      empty={empty}
      onAction={onAction}
    />
  ) : (
    <>
      {owners.length ? (
        <ListView
          label="Owner"
          size="md"
          flush
          items={owners.map((person) => rowOf(person, grouped))}
          groups={grouped ? groupsOf(people, ROLES.filter((role) => role.id === "owner")) : undefined}
          onAction={onAction}
        />
      ) : null}
      {others.length || !owners.length ? (
        <ListView
          label="Members and invites"
          size="md"
          flush
          selection="multiple"
          groupSelectAll={grouped}
          selected={selectedIds}
          onSelectedChange={setSelected}
          items={others.map((person) => rowOf(person, grouped))}
          groups={grouped ? groupsOf(people, ASSIGNABLE_ROLES) : undefined}
          empty={owners.length ? { title: "No one else matches", description: empty.description } : empty}
          onAction={onAction}
        />
      ) : null}
    </>
  );

  const footer = hidden.length ? (
    <div className="team-members-pattern__footer">
      <Button appearance="ghost" mode="neutral" size="sm" onClick={() => setShowAll(true)}>
        {`Show ${hidden.length} more`}
      </Button>
      <span className="team-members-pattern__caption">{hidden.map(nameOf).join(", ")}</span>
    </div>
  ) : null;

  const bulk = selectedIds.length && state === "ready" ? (
    <div className="team-members-pattern__bulk">
      <span className="team-members-pattern__selected" role="status">{`${selectedIds.length} selected`}</span>
      <DropdownMenu
        trigger="Move to role"
        iconEnd="ChevronDown"
        size="sm"
        align="end"
        groups={[{ items: ASSIGNABLE_ROLES.map((role) => ({ id: role.id, label: role.label })) }]}
        onSelect={moveTo}
      />
      <Button appearance="outline" mode="danger" size="sm" onClick={() => setRemoving(selectedIds)}>
        Remove
      </Button>
    </div>
  ) : null;

  const removingPeople = people.filter((person) => removing.includes(person.id));
  const removeTitle =
    removingPeople.length === 1 ? `Remove ${nameOf(removingPeople[0])}?` : `Remove ${removingPeople.length} people?`;

  const body = justYou ? (
    <div className="layout-content team-members-pattern__stack">
      <Empty
        outlined
        kind="first-use"
        icon="Users"
        title={PAGE.emptyTitle}
        description={PAGE.emptyDescription.replace("{free}", String(free))}
        actions={
          <>
            <Button appearance="outline" mode="neutral" iconStart="Link" size={narrow ? "lg" : "md"} onClick={onCopyInviteLink}>
              Copy invite link
            </Button>
            {inviteButton}
          </>
        }
      />
      <section aria-label={PAGE.rolesHeading} className="layout-split layout-split--thirds">
        {ASSIGNABLE_ROLES.map((role) => (
          <Card key={role.id} size="sm" title={role.label} headingLevel={2}>
            <p className="team-members-pattern__caption">{role.can}</p>
          </Card>
        ))}
      </section>
    </div>
  ) : (
    <div className="layout-content team-members-pattern__stack">
      {seats}
      {narrow ? (
        <>
          {search}
          <div className="team-members-pattern__row">
            {orderControl}
            <span className="team-members-pattern__caption">{plural(people.length, "person", "people")}</span>
          </div>
        </>
      ) : null}
      <Card flush>
        {/* One wrapper, so the toolbar, lists and footer stack with rules and no gap, and only the piece at the
            card's edge takes its corner radius (Card would round every framed child's foot). */}
        <div className="team-members-pattern__list">
          {narrow ? null : (
            <div className="team-members-pattern__toolbar">
              <div className="team-members-pattern__search">{search}</div>
              {orderControl}
              {bulk}
            </div>
          )}
          {state === "loading" ? (
            <div className="team-members-pattern__loading">
              <Skeleton layout="list" lines={6} label="Loading people" />
            </div>
          ) : (
            lists
          )}
          {state === "loading" ? null : footer}
        </div>
      </Card>
    </div>
  );

  const page = (
    <main
      className={`layout-canvas layout-canvas--sticky-header settings-pattern team-members-pattern${narrow ? " layout-shell--viewport settings-pattern--narrow" : ""}`}
      aria-label="Settings: Team"
    >
      <div className="layout-header">
        <PageHeader
          title={PAGE.title}
          subtitle={scope}
          breadcrumbs={narrow ? [{ label: "Settings", onClick: () => goSection(null) }, { label: PAGE.title }] : undefined}
          actions={
            <>
              {headerActions}
              {/* One solid primary: in the header when wide; under the seats when narrow; in the Empty for just you. */}
              {narrow || justYou ? null : inviteButton}
            </>
          }
        />
      </div>
      {body}

      <Drawer
        open={invite}
        side="right"
        fullScreenBelow="sm"
        title="Invite people"
        onClose={() => setInvite(false)}
        footer={
          <div className="team-members-pattern__actions">
            <Button appearance="ghost" mode="neutral" size="sm" onClick={() => setInvite(false)}>
              Cancel
            </Button>
            <Button type="submit" form={`${uid}-invite`} size="sm">
              Send invites
            </Button>
          </div>
        }
      >
        <form id={`${uid}-invite`} className="team-members-pattern__fields" onSubmit={submitInvite}>
          <Field
            label="Email addresses"
            htmlFor={`${uid}-emails`}
            hint={`Separate with commas. Each person takes a seat when they accept; ${free} left.`}
          >
            <Textarea id={`${uid}-emails`} name="emails" rows={3} placeholder="name@company.com" />
          </Field>
          <Field
            label="Role"
            htmlFor={`${uid}-role`}
            hint={ASSIGNABLE_ROLES.find((role) => role.id === inviteRole)?.can}
          >
            <Select
              id={`${uid}-role`}
              name="role"
              options={ASSIGNABLE_ROLES.map((role) => ({ value: role.id, label: role.label }))}
              value={inviteRole}
              onChange={(next) => setInviteRole(String(next) as TeamRole)}
            />
          </Field>
          <Field label="Message (optional)" htmlFor={`${uid}-message`}>
            <Textarea id={`${uid}-message`} name="message" rows={2} defaultValue={PAGE.inviteMessage} />
          </Field>
        </form>
      </Drawer>

      <AlertDialog
        open={removingPeople.length > 0}
        size="sm"
        tone="danger"
        eyebrow="Team"
        title={removeTitle}
        description="They lose access to Northwind Studio right away and their seat frees up."
        consequences={["Invoices and credit notes they made stay."]}
        actionLabel="Remove"
        actionVariant="danger"
        onCancel={() => setRemoving([])}
        onAction={confirmRemove}
      />
    </main>
  );

  return (
    <SettingsPattern section={current} onSectionChange={goSection} sectionHref={sectionHref} appHref={appHref} headerActions={headerActions}>
      {current === "team" ? page : undefined}
    </SettingsPattern>
  );
}
