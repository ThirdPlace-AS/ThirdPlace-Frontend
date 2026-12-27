import { router } from "expo-router";

import { PlacePage } from "@/components/place/PlacePage";
import { Text } from "@/components/ui";
import { placeById } from "@/fixtures";

// Map place detail (every kind: Bedrift, Organisasjon, Byrom): the shared
// PlacePage inside the map's page sheet, as experiences have ExperiencePage
// (user 2026-11-09: "make businesses and places the same map details sheet
// as experience"). Del and Lagre sit in the sheet header and the page top
// bar. The body keeps its Samtalen section, like an experience's (user
// 2026-11-10), the only place it shows since the floating chat card went
// (founder 2026-12-25). The page is the business's or organisation's one profile (user
// 2026-11-10): nothing on it opens a second one. The reviews, what happens
// here, groups and nearby places open as pages (the portal sheet hides while
// the map is out of focus and returns on back).
export function PlaceContent({ id }: { id: string }) {
  const place = placeById(id);
  if (!place) {
    return (
      <Text variant="label" weight="regular" tone="muted">
        Fant ikke stedet.
      </Text>
    );
  }
  return <PlacePage place={place} onNavigate={(href) => router.push(href)} />;
}
