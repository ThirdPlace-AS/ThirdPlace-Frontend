import { router, type Href } from "expo-router";
import { View } from "react-native";

import { attendeesForExperience, experienceById, people } from "@/fixtures";
import { libImage, type LibraryKey } from "@/fixtures/images";
import {
  Avatar,
  Icon,
  Pressable as UIPressable,
  Text,
  useSheetClose,
} from "@/components/ui";
import { peekProps } from "@/features/people/profilePeek";
import { goingLabel, useShowMeAsAttendee } from "@/lib/going";
import { photoSource, useMyProfile } from "@/lib/myProfile";
import { presentation } from "@/theme/motion";

import { useExperienceJoin } from "../hooks/useExperienceJoin";

/** «Morgenkaffe & prat · 6 skal»: the line that explains the list. A
 *  `<Sheet>` shows it as its description (DetailContentRouter's
 *  `useDetailDescription`); the map's own sheet, which has none, above the
 *  rows. Null for no experience. */
export function useAttendeesSummary(id: string | null): string | null {
  const exp = id ? experienceById(id) : undefined;
  const [user] = useExperienceJoin(
    id ?? "",
    exp?.status === "joined" ? "joined" : "none",
  );
  if (!id || !exp) return null;
  const total = attendeesForExperience(id).length + (user === "joined" ? 1 : 0);
  return `${exp.title} · ${goingLabel(total)}`;
}

// Who is going. Phase 16 (founder 2026-11-07, opt-in per person): the public
// list names the host and the people who chose "Vis meg som deltaker", then
// counts the rest ("og 3 andre"); "N skal" counts everyone. The host's own
// tools (`everyone`, from Administrer) list every guest. Once you have
// joined you count too, and you are named only if you opted in.
export function AttendeesContent({
  id,
  everyone = false,
}: {
  id: string;
  everyone?: boolean;
}) {
  const exp = experienceById(id);
  const me = useMyProfile();
  const [user] = useExperienceJoin(
    id,
    exp?.status === "joined" ? "joined" : "none",
  );
  const showMe = useShowMeAsAttendee();
  const joined = user === "joined";
  const all = attendeesForExperience(id);
  const list = everyone ? all : all.filter((a) => a.isHost || a.shown);
  const meShown = joined && (showMe || everyone);
  const total = all.length + (joined ? 1 : 0);
  const others = total - list.length - (meShown ? 1 : 0);
  const personOf = (name: string) => people.find((p) => p.name === name);
  // A row with a profile behind it opens it (controls review 2026-12-24,
  // item 49: the list was inert). Inside a Sheet, the sheet closes first.
  const closeSheet = useSheetClose();
  const summary = useAttendeesSummary(id);
  const openProfile = (personId: string) => {
    const go = () => router.push(`/people/${personId}` as Href);
    if (closeSheet) {
      closeSheet();
      setTimeout(go, presentation.afterExit);
    } else go();
  };

  return (
    <View className="gap-3">
      {/* Inside a <Sheet> the line is its description (design audit
          2026-12-25: a caption here); the map's sheet has no description,
          so it sits here in the same body muted style. */}
      {summary && !closeSheet ? (
        <Text variant="body" tone="muted">
          {summary}
        </Text>
      ) : null}
      {/* Every row 44 pt tall, linked or not (sheets review 2026-12-24:
          «Du» and rows without a profile were shorter). */}
      {meShown ? (
        <View className="min-h-target flex-row items-center gap-3">
          <Avatar initials="DU" source={photoSource(me.avatar)} />
          <Text variant="body" className="flex-1">
            Du
          </Text>
        </View>
      ) : null}
      {total === 0 ? (
        <Text variant="label" weight="regular" tone="muted">
          Ingen deltakere ennå.
        </Text>
      ) : (
        list.map((a) => {
          const person = personOf(a.name);
          const key = person?.avatar as LibraryKey | undefined;
          const body = (
            <>
              <Avatar
                initials={a.initials}
                source={key ? libImage(key) : undefined}
                decorative
              />
              <Text variant="body" className="flex-1">
                {a.name}
              </Text>
              {a.isHost ? (
                <View className="rounded-full bg-ink px-2 py-1">
                  <Text variant="caption" weight="semibold" tone="onInk">
                    Vert
                  </Text>
                </View>
              ) : null}
            </>
          );
          return person ? (
            <UIPressable
              key={a.id}
              accessibilityRole="link"
              accessibilityLabel={`${a.name}${a.isHost ? ", vert" : ""}. Se profilen`}
              onPress={() => openProfile(person.id)}
              {...peekProps(person.id)}
              contentClassName="min-h-target flex-row items-center gap-3"
            >
              {body}
              <Icon name="chevron-forward" size="sm" tone="muted" />
            </UIPressable>
          ) : (
            <View
              key={a.id}
              className="min-h-target flex-row items-center gap-3"
            >
              {body}
            </View>
          );
        })
      )}
      {others > 0 ? (
        <Text variant="caption" tone="muted">
          og {others} {others === 1 ? "annen" : "andre"}
        </Text>
      ) : null}
    </View>
  );
}
