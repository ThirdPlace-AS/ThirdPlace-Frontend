// Page shell for a place or group opened as a route (Phase 12 H4c): header
// with back (the map when opened from a deep link), the same detail content
// the map sheet shows, and a sheet for short sub-views. Links to other whole
// entities (an experience, all reviews) open their own page.
import { router } from "expo-router";
import { useState, type ReactNode } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { titleFor, DetailContent } from "@/components/map/DetailContentRouter";
import type { PushFn, SheetTarget } from "@/components/map/sheetTypes";
import { EmptyState, Header, pageBody, Screen, Sheet } from "@/components/ui";
import { routeFor } from "@/lib/entityRoutes";
import { goBackOr } from "@/lib/navigation";
import { useElevation, useRaisedEdge } from "@/theme";

// A content page's body (DESIGN_SYSTEM.md "Hierarchy and page layout"):
// 24 at the sides, as the place and experience pages.
const CONTENT_BODY = "grow px-6 pb-12 pt-4";

export function EntityPage({
  title,
  missing,
  trailing,
  footer,
  content = false,
  children,
}: {
  /** The page's one action as a floating card at the bottom, as on an
   *  experience's page (controls review 2026-12-24, item 52). */
  footer?: ReactNode;
  title: string;
  /** The header's right side (a group's ••• menu). */
  trailing?: ReactNode;
  /** Shown instead of the content when the id is unknown. */
  missing?: string;
  /** A content page (community, enterprise): 24 at the sides and the
   *  children's own 32 between sections; the group page keeps the
   *  utility body. */
  content?: boolean;
  /** Render prop: the page content, given a push that routes whole entities
   *  and opens everything else in the page's sheet. */
  children: (push: PushFn) => ReactNode;
}) {
  const [sub, setSub] = useState<SheetTarget[]>([]);
  const push: PushFn = (t) => {
    const href = routeFor(t);
    if (href) router.push(href);
    else setSub((s) => [...s, t]);
  };
  const top = sub[sub.length - 1];
  const elev = useElevation();
  const edge = useRaisedEdge();
  const [footerH, setFooterH] = useState(0);
  const insets = useSafeAreaInsets();
  const withFooter = !!footer && !missing;
  return (
    <Screen edges={["top", "bottom"]}>
      <Header title={title} trailing={missing ? undefined : trailing} />
      {missing ? (
        <EmptyState
          icon="map-outline"
          title={missing}
          actionLabel="Til kartet"
          onAction={() => goBackOr("/map")}
        />
      ) : (
        <ScrollView
          contentContainerClassName={content ? CONTENT_BODY : pageBody.blocks}
          // The last section ends 24 above the floating card.
          contentContainerStyle={
            withFooter ? { paddingBottom: footerH + 24 } : undefined
          }
          keyboardShouldPersistTaps="handled"
        >
          {children(push)}
        </ScrollView>
      )}
      {withFooter ? (
        <View
          pointerEvents="box-none"
          className="absolute inset-x-0 px-gutter pb-3"
          // Above the gesture bar: Screen pads its content, but an absolute
          // child sits on the padding box's edge.
          style={{ bottom: insets.bottom }}
          onLayout={(e) => {
            const h = Math.round(e.nativeEvent.layout.height);
            if (h > 0 && h !== footerH) setFooterH(h);
          }}
        >
          <View
            className={`rounded-md ${edge} bg-surface px-4 py-3`}
            style={elev.e2}
          >
            {footer}
          </View>
        </View>
      ) : null}
      {top ? (
        <Sheet
          visible
          onClose={() => setSub([])}
          title={titleFor(top)}
          onBack={
            sub.length > 1 ? () => setSub((s) => s.slice(0, -1)) : undefined
          }
        >
          <DetailContent
            target={top}
            push={(t) => {
              const href = routeFor(t);
              if (href) {
                setSub([]);
                router.push(href);
              } else setSub((s) => [...s, t]);
            }}
          />
        </Sheet>
      ) : null}
    </Screen>
  );
}
