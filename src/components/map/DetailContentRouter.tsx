import { memo } from "react";

import { experienceById, groupById, placeById } from "@/fixtures";

import {
  AttendeesContent,
  useAttendeesSummary,
} from "./content/AttendeesContent";
import { CheckinContent } from "./content/CheckinContent";
import { ExperienceContent } from "./content/ExperienceContent";
import { GroupContent } from "./content/GroupContent";
import { HostContent } from "./content/HostContent";
import { PlaceContent } from "./content/PlaceContent";
import { ReviewsContent } from "./content/ReviewsContent";
import type { PushFn, SheetTarget } from "./sheetTypes";

// The per-kind detail dispatcher + title resolver for a SheetTarget. Extracted
// from MapDetailSheet so the SAME detail rendering ("as in the map") can be
// reused by the swipe screen's in-place expand — both render DetailContent with
// their own in-sheet push/back stack.

export function titleFor(t: SheetTarget): string {
  switch (t.kind) {
    case "place":
      return placeById(t.id)?.name ?? "Sted";
    case "experience":
      return experienceById(t.id)?.title ?? "Arrangement";
    case "group":
      return groupById(t.id)?.name ?? "Gruppe";
    case "reviews":
      return "Anmeldelser";
    case "attendees":
    case "guests":
      return "Deltakere";
    case "host":
      return "Administrer";
    case "checkin":
      return "Innsjekk";
  }
}

/** The `<Sheet description>` for a sub-view, where it has one: the
 *  attendee list's «Tittel · N skal» (design audit 2026-12-25). A hook, as
 *  the count follows your own join. */
export function useDetailDescription(
  t: SheetTarget | undefined,
): string | undefined {
  const attendees = t?.kind === "attendees" || t?.kind === "guests";
  const summary = useAttendeesSummary(attendees && t ? t.id : null);
  return attendees ? (summary ?? undefined) : undefined;
}

// Memoised (speed pass 0345): a page body is the heaviest thing in the
// detail sheet; it renders again only when its target or push changes.
export const DetailContent = memo(function DetailContent({
  target,
  push,
}: {
  target: SheetTarget;
  push: PushFn;
}) {
  switch (target.kind) {
    case "place":
      return <PlaceContent id={target.id} />;
    case "experience":
      return <ExperienceContent id={target.id} push={push} />;
    case "reviews":
      return <ReviewsContent id={target.id} />;
    case "attendees":
      return <AttendeesContent id={target.id} />;
    case "guests":
      return <AttendeesContent id={target.id} everyone />;
    case "host":
      return <HostContent id={target.id} push={push} />;
    case "group":
      return <GroupContent id={target.id} />;
    case "checkin":
      return <CheckinContent id={target.id} />;
  }
});
