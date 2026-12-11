import { Badge } from "../../../../packages/kit/ui/Badge";
import { Tag } from "../../../../packages/kit/ui/Tag";
import { Avatar } from "../../../../packages/kit/ui/Avatar";
import { AvatarGroup } from "../../../../packages/kit/ui/AvatarGroup";
import { Kbd } from "../../../../packages/kit/ui/Kbd";
import { Count } from "../../../../packages/kit/ui/Count";
import { Delta } from "../../../../packages/kit/ui/Delta";
import { Demo, Gallery, Row } from "./Chrome";

export default function OverviewBadgesIdentity() {
  return (
    <Gallery
      family="badges & identity"
      title="Badges, tags & identity"
      description="Small labels that state status, category or who. Badge is read-only status, Tag is a removable or selectable token, Count and Delta carry numbers, Avatar and AvatarGroup carry people."
    >
      <Row name="Badge" note="tone × appearance">
        <Demo label="soft">
          <Badge tone="neutral">Draft</Badge>
          <Badge tone="primary">Active</Badge>
          <Badge tone="success">Paid</Badge>
          <Badge tone="warning">Pending</Badge>
          <Badge tone="danger">Failed</Badge>
          <Badge tone="info">Beta</Badge>
          <Badge tone="highlight">New</Badge>
        </Demo>
        <Demo label="other">
          <Badge tone="success" appearance="solid">Live</Badge>
          <Badge tone="info" appearance="tint">Synced</Badge>
          <Badge tone="neutral" appearance="outline">Internal</Badge>
          <Badge tone="danger" icon="TriangleAlert">Blocked</Badge>
        </Demo>
      </Row>
      <Row name="Tag" note="dot, count, avatar, removable">
        <Demo label="tags">
          <Tag>Billing</Tag>
          <Tag dot="success">Healthy</Tag>
          <Tag count={12}>Open</Tag>
          <Tag avatar={{ name: "Ana Reyes" }}>Ana Reyes</Tag>
          <Tag removable>urgent</Tag>
          <Tag selectable defaultSelected>Selected</Tag>
        </Demo>
      </Row>
      <Row name="Count · Delta · Kbd" note="numbers and keys">
        <Demo label="count">
          <Count count={3} />
          <Count count={12} intent="danger" />
          <Count count={150} max={99} intent="neutral" />
        </Demo>
        <Demo label="delta">
          <Delta value="12.4%" direction="up" />
          <Delta value="3.1%" direction="down" />
          <Delta value="0%" direction="flat" />
          <Delta value="8%" direction="down" goodWhen="down" appearance="soft" />
        </Demo>
        <Demo label="kbd">
          <Kbd>⌘</Kbd>
          <Kbd>K</Kbd>
          <Kbd>Esc</Kbd>
        </Demo>
      </Row>
      <Row name="Avatar · AvatarGroup" note="xs → xl, presence">
        <Demo label="sizes">
          <Avatar name="Ana Reyes" size="xs" />
          <Avatar name="Ana Reyes" size="sm" />
          <Avatar name="Ana Reyes" size="md" presence="online" />
          <Avatar name="Ben Okafor" size="lg" tone="info" />
          <Avatar name="Acme Ops" size="xl" shape="square" tone="accent" />
        </Demo>
        <Demo label="group">
          <AvatarGroup
            max={4}
            ariaLabel="Run owners"
            items={[
              { name: "Ana Reyes" },
              { name: "Ben Okafor" },
              { name: "Chen Li" },
              { name: "Dara Singh" },
              { name: "Eli Novak" },
              { name: "Fay Moreau" },
            ]}
          />
        </Demo>
      </Row>
    </Gallery>
  );
}
