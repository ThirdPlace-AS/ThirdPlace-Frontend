import { useState } from "react";
import { View } from "react-native";

import { LeaveSheet } from "@/components/actions/ActionSheets";
import { Card, Divider, Icon, IconDisc, ListRow, Text } from "@/components/ui";
import type { MockExperience } from "@/fixtures";

import { useExperienceJoin } from "../map/hooks/useExperienceJoin";
import { joinedActions, useJoinSession } from "./joinedActions";
import { presentation } from "@/theme";

// «Du er med» on the page itself (review 2026-11-18 PR-03): once joined, the
// page keeps the time and meeting point, the reminder, the calendar and the
// way out. The chat and the route are elsewhere on the page (info walk C2).
// Shown only to a signed-in viewer who joined and is not the host; the page
// decides that. Join state is local (BLOCKED_CONTRACT_GAP). Leaving says
// nothing about joining again: founder Q5 is open.
export function JoinedCard({ experience }: { experience: MockExperience }) {
  const [, setUser] = useExperienceJoin(experience.id, "none");
  const { session, when } = useJoinSession(experience);
  const [leaving, setLeaving] = useState(false);
  const actions = joinedActions(experience, session, undefined, true);
  return (
    <Card className="gap-2">
      <View className="flex-row items-center gap-3">
        <IconDisc tone="success">
          <Icon name="checkmark" size="md" tone="success" />
        </IconDisc>
        <View className="flex-1 gap-1">
          <Text variant="title" accessibilityRole="header">
            Du er med
          </Text>
          <Text variant="label" weight="regular" tone="muted" numberOfLines={2}>
            {when} · {experience.meetingPoint.name}
          </Text>
        </View>
      </View>
      {/* The next steps as plain list rows (icon, label, chevron; a tint on
          press): one disc, the header's tick, leads the card. */}
      <View>
        {actions.map((a) => (
          <ListRow
            key={a.label}
            variant="sheet"
            icon={a.icon}
            title={a.label}
            onPress={a.onPress}
          />
        ))}
      </View>
      {/* The way out is a destructive row, last and apart (design audit
          2026-12-25: a centred ink «Forlat» had no danger tone). */}
      <Divider />
      <ListRow
        variant="sheet"
        icon="exit-outline"
        title="Forlat"
        danger
        chevron={false}
        onPress={() => setLeaving(true)}
      />
      {leaving ? (
        <LeaveSheet
          title={`Vil du forlate «${experience.title}»?`}
          onClose={() => setLeaving(false)}
          // After the sheet has gone: leaving unmounts this card, and the
          // sheet with it (one Modal at a time, 200 ms exit).
          onConfirm={() =>
            setTimeout(() => setUser("none"), presentation.afterExit)
          }
        />
      ) : null}
    </Card>
  );
}
