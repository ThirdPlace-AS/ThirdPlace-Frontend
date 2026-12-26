import {
  router,
  useFocusEffect,
  useLocalSearchParams,
  type Href,
} from "expo-router";
import {
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  BackHandler,
  Keyboard,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { media } from "@/theme";

import {
  useLargeText,
  useTextSize,
  ErrorState,
  Icon,
  IconButton,
  Loader,
  Text,
  Pressable as UIPressable,
} from "@/components/ui";
import { Illustration } from "@/components/illustrations/Illustration";
import { canUseMapbox, MapCanvas } from "@/components/map/MapCanvas";
import { DiscoveryModeTabs } from "@/components/map/DiscoveryModeTabs";
import { MapFilterButton } from "@/components/map/MapFilterButton";
import { searchBarHeight } from "@/components/map/searchBarHeight";
import {
  MapDetailSheet,
  type MapDetailSheetHandle,
} from "@/components/map/MapDetailSheet";
import { MapFilterSheet } from "@/components/map/MapFilterSheet";
import { MapEmptyCard, MapStateCard } from "@/components/map/MapStateCard";
import { MapLayerSheet } from "@/components/map/MapLayerSheet";
import { MapLocationSheet } from "@/components/map/MapLocationSheet";
import { basemapFor } from "@/components/map/mapStyles";
import { setMapType, useMapChoice } from "@/lib/mapChoice";
import { setPageCovers, useSearchCovers } from "@/lib/pageCover";
import {
  ACCEPT_INVITE_PARAM,
  acceptsInvite,
  INVITED_BY_PARAM,
  invitedByFrom,
  setMapInvite,
} from "@/lib/inviteParam";
import { StatusBarStyle } from "@/components/ui/StatusBarStyle";
import type {
  DiscoveryItem,
  DiscoveryMode,
} from "@/components/map/types/mapPresentation";
import { locateFly, useMapCamera } from "@/components/map/hooks/useMapCamera";
import {
  focusPadding,
  pageMidHeight,
} from "@/components/map/services/pinCamera";
import type { FrameGoal } from "@/components/map/services/bounds";
import { preOpenSheet } from "@/components/map/services/sheetPreOpen";
import { isPageKind } from "@/components/map/pageTarget";
import { useTimeOfDayStyle } from "@/components/map/hooks/useTimeOfDayStyle";
import { useMapLocation } from "@/components/map/hooks/useMapLocation";
import { USER_PUCK } from "@/components/map/userPuck";
import { useMapDiscovery } from "@/components/map/hooks/useMapDiscovery";
import { useSwipePrefetch } from "@/components/map/hooks/useSwipePrefetch";
import { useMapFilters } from "@/components/map/hooks/useMapFilters";
import { useMapSaved } from "@/components/map/hooks/useMapSaved";
import {
  mapBackAction,
  SNAP_FULL,
  SNAP_PEEK,
  useMapSelection,
} from "@/components/map/hooks/useMapSelection";
import { SignInPrompt } from "@/components/SignInPrompt";
import { WhatsNewOnFocus } from "@/components/WhatsNewSheet";
import { MapPinHint } from "@/components/map/MapPinHint";
import { isCameraOnMe } from "@/components/map/services/cameraOnMe";
import { getUserLocation } from "@/lib/userLocation";
import { markHintSeen } from "@/lib/hints";
import { useGuestMode } from "@/components/map/hooks/useGuestMode";
import { MapBrowseSheet } from "@/components/map/MapBrowseSheet";
import { MOCK_WEATHER, AREAS, places } from "@/fixtures";
import { useMockResource } from "@/hooks/useMockResource";
import { useLoadPhase } from "@/hooks/useLoadPhase";
import { useOfflineAtLoad } from "@/hooks/useOfflineAtLoad";
import { useNotificationReads } from "@/hooks/useNotificationReads";
import { setDevSimulation, useDevSimulation } from "@/lib/devSimulation";
import { setMapTarget } from "@/lib/signInReturn";

// Map discovery surface. Thin composition over feature hooks:
// filters/search, discovery mode, selection (detail sheet), camera, location.
// One empty list while loading, so the memoised map children keep their props.
const NO_ITEMS: DiscoveryItem[] = [];
const NO_FRAME = { n: 0, goal: "few" as FrameGoal };
/** A linked item opens even if the basemap has not loaded by then. */
const MAP_READY_FALLBACK_MS = 3000;

// Map-only — no list view. All data is MOCK fixtures (no backend).
export default function MapScreen() {
  const insets = useSafeAreaInsets();
  const large = useLargeText();
  const textSize = useTextSize();
  // A set height that grows with the text (searchBarHeight, 0858).
  const barStyle = useMemo(
    () => ({ height: searchBarHeight(textSize) }),
    [textSize],
  );
  const { height: windowHeight } = useWindowDimensions();
  // Keep the bottom-right map tools clear of the persistent ~12% browse peek.
  // Tools sit just above the browse peek: its measured height once known
  // (12 % of the window left ~30 dp of extra gap on tall phones).
  const [peekH, setPeekH] = useState<number | null>(null);
  const browsePeekClearance = peekH ?? Math.round(windowHeight * 0.12);
  const [filterOpen, setFilterOpen] = useState(false);
  const [locationOpen, setLocationOpen] = useState(false);
  // The browse peek's area line opens Posisjon (controls review item 36).
  const openLocationSheet = useCallback(() => setLocationOpen(true), []);
  // Posisjon is filled only while the camera rests on the person (controls
  // review 2026-12-24, item 35); it followed the permission before. Set
  // when the camera comes to rest, so a GPS fix renders nothing.
  const [cameraOnMe, setCameraOnMe] = useState(false);
  const handleCameraIdle = useCallback((center: [number, number]) => {
    const { coord, nativeCoord } = getUserLocation();
    const on = isCameraOnMe(center, [coord, nativeCoord]);
    setCameraOnMe((was) => (was === on ? was : on));
  }, []);
  const [layerOpen, setLayerOpen] = useState(false);
  const {
    styleKey,
    auto: styleAuto,
    selectStyle,
    enableAuto,
  } = useTimeOfDayStyle();
  // Kartlag: map type (Standard / Satellitt / Terreng) x time-of-day style,
  // both kept on the phone (src/lib/mapChoice.ts, deviceSettings.ts).
  const { mapType } = useMapChoice();
  const basemap = basemapFor(mapType, styleKey);
  // Satellitt and the dusk/night basemaps are dark whatever the app theme, so
  // pin titles and status-bar icons go light over them; the themed SoftMap
  // follows the theme.
  const darkBasemap = canUseMapbox && basemap.dark;
  // Bumped to force the browse sheet to expand (SoftMap cluster tap).
  const [browseExpand, setBrowseExpand] = useState(0);

  const filters = useMapFilters();
  const saved = useMapSaved();
  const discovery = useMapDiscovery({
    places: filters.filteredPlaces,
    query: filters.query,
    savedIds: saved.savedIds,
    time: filters.filters.time,
    hasSpots: filters.filters.hasSpots,
    filters: filters.filters,
  });
  const selection = useMapSelection();
  const camera = useMapCamera();
  const location = useMapLocation();
  // Where the native map opens (read once by it; later moves are requests).
  const [initialCenter] = useState(() => location.center);
  // The GPS and compass watches run only while the map is in front (speed
  // pass 0346): the tab stays mounted behind Sveip, Chat and Profil.
  const { pause: pauseLocation, resume: resumeLocation } = location;
  useFocusEffect(
    useCallback(() => {
      resumeLocation();
      return () => pauseLocation();
    }, [pauseLocation, resumeLocation]),
  );

  // Stable methods (the hooks useCallback these) for memo-friendly handlers.
  const { selectMarker, back: sheetBack, close: sheetClose } = selection;

  // /map?focus=<kind>:<id>&at=<stamp> (e.g. "Vis på kartet" in the Steder
  // deck) opens that item's detail once per request; the stamp tells repeat
  // taps apart because the tab stays mounted.
  const {
    focus,
    at,
    q,
    sq,
    peek,
    [INVITED_BY_PARAM]: invitedBy,
    [ACCEPT_INVITE_PARAM]: acceptParam,
  } = useLocalSearchParams<{
    focus?: string;
    /** Who invited the viewer to the focused experience (a Varsler
     *  invite, walk 4 2026-12-25): its page says so at the top. */
    [INVITED_BY_PARAM]?: string;
    /** Godta: the page sheet's Bli med card answers the invite once. */
    [ACCEPT_INVITE_PARAM]?: string;
    at?: string;
    /** Open the focused item at the peek snap, the tab bar in view (the
     *  first map after onboarding, audit F19). */
    peek?: string;
    q?: string;
    /** The /search query a focused item was picked with (0469). */
    sq?: string;
  }>();
  // While the item picked on /search is the sheet's root, back returns to
  // that search, query and all (0469).
  const [fromSearch, setFromSearch] = useState<{
    query: string;
    target: string;
  } | null>(null);
  const [invite, setInvite] = useState<{
    personId: string;
    target: string;
    accept: boolean;
  } | null>(null);
  const focusKey = focus ? `${focus}:${at ?? ""}` : undefined;
  const [focusedKey, setFocusedKey] = useState<string | undefined>(undefined);
  // A linked item opens once the map is up (its first style loaded, or
  // MAP_READY_FALLBACK_MS without one): opened with the map's first mount,
  // its page rode the same passes as the native map and the first map after
  // onboarding froze for seconds on a grey map (emulator 2026-12-11).
  const [mapReady, setMapReady] = useState(false);
  const handleMapReady = useCallback(() => setMapReady(true), []);
  // The browse list and the (closed) page sheet mount one frame after the
  // screen's first commit (0721): mounted with it, they held that commit, and
  // with it the tap's move off «Du er inne», for about 0.8 s. Nothing on the
  // first frame needs them. A linked item opens one commit after they are in
  // (sheetsReady): opened in the render that mounted the page sheet, the
  // sheet started with the item already chosen and never slid up (phone
  // 2026-12-11).
  const [sheetsMounted, setSheetsMounted] = useState(false);
  const [sheetsReady, setSheetsReady] = useState(false);
  useEffect(() => {
    let id = requestAnimationFrame(() => {
      setSheetsMounted(true);
      id = requestAnimationFrame(() => setSheetsReady(true));
    });
    return () => cancelAnimationFrame(id);
  }, []);
  useEffect(() => {
    const t = setTimeout(handleMapReady, MAP_READY_FALLBACK_MS);
    return () => clearTimeout(t);
  }, [handleMapReady]);
  // A pick from the list or a link zooms the map in until its pin leaves the
  // cluster; a pin tap keeps the zoom (Phase 19 S4b).
  const [zoomToPick, setZoomToPick] = useState(false);
  if (focusKey && focusKey !== focusedKey && mapReady && sheetsReady) {
    setFocusedKey(focusKey);
    setZoomToPick(true);
    const [kind, id] = (focus ?? "").split(":");
    if ((kind === "place" || kind === "experience") && id) {
      // A search pick opens the page at full height too (M5); the first
      // map after onboarding keeps its peek.
      selection.openTarget({ kind, id }, peek ? SNAP_PEEK : SNAP_FULL);
      setFromSearch(
        sq !== undefined ? { query: sq, target: `${kind}:${id}` } : null,
      );
      const inviter = kind === "experience" ? invitedByFrom(invitedBy) : null;
      setInvite(
        inviter
          ? {
              personId: inviter,
              target: `${kind}:${id}`,
              accept: acceptsInvite(acceptParam),
            }
          : null,
      );
    }
  }
  // /map?q=<text>&at=<stamp> (submitted on the /search page) applies the
  // text as the map's search filter, once per submit.
  const queryKey = q !== undefined ? `${q}:${at ?? ""}` : undefined;
  const [queriedKey, setQueriedKey] = useState<string | undefined>(undefined);
  // The query submitted on /search: back returns there with it while the
  // map still shows it (phone sweep 2026-11-26).
  const [submitted, setSubmitted] = useState<string | null>(null);
  // New results ask the map to bring them into view when too few of them
  // are (MapboxMap frameRequest): a submitted search, applied filters, a
  // mode, set in the same commit as the results. A submitted search shows
  // all of its results, a new Hvor area the results around it
  // (services/bounds.ts FrameGoal).
  const [frame, setFrame] = useState<{ n: number; goal: FrameGoal }>(NO_FRAME);
  const requestFrame = useCallback(
    (goal: FrameGoal) => setFrame((f) => ({ n: f.n + 1, goal })),
    [],
  );
  if (queryKey && queryKey !== queriedKey) {
    setQueriedKey(queryKey);
    filters.setQuery(q ?? "");
    setSubmitted(q ?? "");
    requestFrame("all");
    // «Vis alle N på kartet» opens the list at its middle, titled with the
    // query (walk 4, 2026-12-25; Google Maps shows a search's results so).
    if (q) setBrowseExpand((n) => n + 1);
  }
  const searchQuery =
    submitted && submitted === filters.query ? submitted : null;
  const { setQuery: setMapQuery } = filters;
  const { setMode: setDiscoveryMode } = discovery;
  // «Fjern søket» in the empty card: the same as the bar's ✕.
  const clearMapQuery = useCallback(() => {
    setMapQuery("");
    setSubmitted(null);
  }, [setMapQuery]);

  // Android back key: an open detail sheet steps back / closes first, so back
  // does not leave the map with the sheet still up. Only while the map is
  // focused; Modal sheets (Filtre, Kartlag, …) handle back themselves.
  const sheetDepth = selection.sheetStack.length;
  const sheetRoot = selection.sheetStack[0];
  const sheetRootKey = sheetRoot ? `${sheetRoot.kind}:${sheetRoot.id}` : "";
  // Closed (swipe, scrim) or replaced by a pin tap: a later open is not
  // from search.
  if (fromSearch && fromSearch.target !== sheetRootKey) setFromSearch(null);
  // The same for an invite the map opened (walk 4): only while that
  // experience is the sheet's root.
  if (invite && invite.target !== sheetRootKey) setInvite(null);
  useEffect(() => {
    setMapInvite(
      invite
        ? {
            experienceId: invite.target.slice("experience:".length),
            personId: invite.personId,
            accept: invite.accept,
          }
        : null,
    );
  }, [invite]);
  // The detail in front is where a sign-in asked for from it returns
  // (founder 2026-11-19 Q1, src/lib/signInReturn.ts).
  const sheetTop = selection.sheetStack[selection.sheetStack.length - 1];
  useEffect(() => {
    setMapTarget(sheetTop ?? null);
  }, [sheetTop]);
  const detailRef = useRef<MapDetailSheetHandle>(null);
  // The detail sheet's live position, read by the browse sheet on the UI
  // thread so it can come back while the detail slides out (0574).
  const detailPosition = useSharedValue(-1);
  // Whether the detail sheet is the full-screen page, read only by the back
  // key: a ref, so reaching the top does not re-render the whole map screen
  // (speed pass 0345; the sheet itself owns the status bar).
  const detailIsPage = useRef(false);
  // While a place or experience fills the screen as a page, the map under it
  // is out of TalkBack's way (phone sweep 2026-11-26: the map's search,
  // pills and buttons were read before the page). The page sheet lives in the
  // root portal, outside this View, so it stays readable. The View is kept
  // out of view flattening (collapsable false): when the prop flipped, the
  // native tree was rebuilt and the map's surface was destroyed and made
  // again, one black map frame as the page closed (phone log, 0575).
  const [pageUp, setPageUp] = useState(false);
  // Søk over the map (0617): its map and buttons leave TalkBack's way once
  // the fade is done.
  const searchCovers = useSearchCovers();
  const handlePageChange = useCallback((isPage: boolean) => {
    detailIsPage.current = isPage;
    setPageUp(isPage);
    setPageCovers(isPage);
  }, []);
  // The tab bar stays readable when the map screen goes away under a page.
  useEffect(() => () => setPageCovers(false), []);
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        const action = mapBackAction(
          sheetDepth,
          detailIsPage.current,
          fromSearch !== null,
          searchQuery !== null,
        );
        if (action === "back") sheetBack();
        else if (action === "collapse") detailRef.current?.collapse();
        else if (action === "close") sheetClose();
        else if (action === "search" && fromSearch) {
          sheetClose();
          router.push({
            pathname: "/search",
            params: { q: fromSearch.query, resume: "1" },
          });
        } else if (action === "search" && searchQuery !== null) {
          // Undo the submit: the map drops the query, Søk shows it again.
          setMapQuery("");
          setSubmitted(null);
          router.push({
            pathname: "/search",
            params: { q: searchQuery, resume: "1" },
          });
        }
        return action !== "none";
      });
      return () => sub.remove();
    }, [
      sheetDepth,
      fromSearch,
      searchQuery,
      setMapQuery,
      sheetBack,
      sheetClose,
    ]),
  );

  // Mock async load so the surface can show loading/error states (no backend).
  // `mapOffline` is a dev switch (app/_sandbox/simulate) that forces an error;
  // `slowLoad` makes a load take 3 s so the skeleton → loader hand-off shows.
  // No network (src/lib/network.ts) fails a load that starts while offline
  // the same way, and the map loads again by itself once the network is
  // back. A map that has loaded stays when the network drops (review
  // 2026-12-26: a second without signal closed the open sheet); only the
  // pill says so.
  const { mapOffline, slowLoad } = useDevSimulation();
  const { offlineAtLoad, noteLoad } = useOfflineAtLoad();
  const offline = mapOffline || offlineAtLoad;
  const { status, reload: reloadResource } = useMockResource(places, {
    delayMs: slowLoad ? 3000 : 500,
    // No fake wait on open: the fixtures are already here. "Prøv igjen" and
    // the dev offline switch still show the loading / error states.
    immediate: true,
    simulate: offline ? "error" : "success",
  });
  const loading = status === "loading";
  // Skeleton (browse list) for the first 2 s, then the loader (DESIGN_SYSTEM
  // §4 "Loading").
  const loadPhase = useLoadPhase(loading);

  // R28: pre-render the Sveip tab once the map has content and has been left
  // alone for a moment (no open sheet, pick or mode change; speed pass 0352).
  useSwipePrefetch(
    status === "success",
    selection.selectedMarkerId,
    discovery.mode,
  );
  const errored = status === "error";
  // Every load reads the network as it starts.
  const reload = useCallback(() => {
    noteLoad();
    reloadResource();
  }, [noteLoad, reloadResource]);
  // Turning the slow-load switch on reloads the map once so the slow path runs.
  useEffect(() => {
    if (slowLoad) reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slowLoad]);

  const retry = () => {
    setDevSimulation({ mapOffline: false });
    reload();
  };

  const items = discovery.items;
  // What makes the browse list a new list (item 37): a save or the clock's
  // minute change the items, not this key.
  const browseListKey = useMemo(
    () =>
      `${discovery.mode}|${filters.query}|${JSON.stringify(filters.filters)}`,
    [discovery.mode, filters.query, filters.filters],
  );
  const noResults = !loading && !errored && items.length === 0;

  // Unread badge on the bell (MOCK — static demo notifications, no real inbox).
  const { unread: unreadNotifs } = useNotificationReads();

  const itemByMarker = useMemo(() => {
    const map = new Map(items.map((i) => [i.markerId, i]));
    return map;
  }, [items]);
  // A map opened by a link (/map?focus=, the first map after onboarding)
  // starts its camera at that item, so the basemap loads once there and not
  // first at the fitted view (0720). Read once, like initialCenter.
  const [initialFocus] = useState(() =>
    focus ? (itemByMarker.get(focus)?.coord ?? null) : null,
  );

  // Room around a centred pin (services/pinCamera.ts): the map's own height
  // (it ends at the tab bar, which the page sheet covers) and the bottom of
  // the search bar and mode chips, both measured once.
  const [screenH, setScreenH] = useState<number | null>(null);
  const [topH, setTopH] = useState<number | null>(null);
  const handleScreenLayout = useCallback((e: LayoutChangeEvent) => {
    const h = Math.round(e.nativeEvent.layout.height);
    setScreenH((prev) => (prev === h ? prev : h));
  }, []);
  const handleTopLayout = useCallback((e: LayoutChangeEvent) => {
    const { y, height } = e.nativeEvent.layout;
    const h = Math.round(y + height);
    setTopH((prev) => (prev === h ? prev : h));
  }, []);
  // The browse list's full snap ends 4 px under the mode chips (user
  // 2026-11-25). topH includes the top controls' 8 px bottom padding (pb-2)
  // and the chip row's own 4 px (DiscoveryModeTabs py-1), so the pills end
  // 12 px above it.
  const browseFullH =
    screenH != null && topH != null ? screenH - (topH - 12) - 4 : null;
  const pinPadding = useMemo(
    () =>
      focusPadding({
        windowH: windowHeight,
        mapH: screenH ?? windowHeight,
        top: topH ?? insets.top,
      }),
    [windowHeight, screenH, topH, insets.top],
  );

  // Coord of the selected marker — pans the camera to center the pin above the
  // detail sheet (Google-Maps style). Null when nothing is selected.
  const focusCoord = useMemo(() => {
    const id = selection.selectedMarkerId;
    return id ? (itemByMarker.get(id)?.coord ?? null) : null;
  }, [selection.selectedMarkerId, itemByMarker]);

  // Back, ← or a drag from the full-screen page lands at the middle snap,
  // which used to cover the pin (it was centred above the peek). While the
  // page still hides the map, pan the pin into the strip left above the
  // sheet, keeping the zoom, as Google Maps does on the way back from a place.
  const midPadding = useMemo(
    () =>
      focusPadding({
        windowH: windowHeight,
        mapH: screenH ?? windowHeight,
        top: topH ?? insets.top,
        sheetH: pageMidHeight(windowHeight),
      }),
    [windowHeight, screenH, topH, insets.top],
  );
  const { panTo } = camera;
  // Changes only with the selection, when the sheet renders anyway.
  const handleCollapse = useCallback(() => {
    if (focusCoord) panTo(focusCoord, midPadding);
  }, [focusCoord, midPadding, panTo]);

  // Handlers passed to memoized children are stabilized so the memo holds.
  // Tapping a marker opens the detail sheet at the 16% peek (see useMapSelection).
  // Returns whether it selected: the map then keeps the ring it drew from the
  // press (MapboxMap, services/pinSelection.ts) or puts the old one back.
  const handleSelectMarker = useCallback(
    (markerId: string): boolean => {
      const item = itemByMarker.get(markerId);
      if (!item) return false;
      // The first pin tap answers the map's tip (D5).
      markHintSeen("mapPinTap");
      // The loading state (0583): the waiting page sheet starts up now, on
      // the UI thread, before this selection's render holds the JS thread.
      if (isPageKind(item.kind)) preOpenSheet();
      setZoomToPick(false);
      selectMarker(item);
      return true;
    },
    [itemByMarker, selectMarker],
  );

  // Browse-list rows: open the page at full height and zoom to the pin (M5,
  // phone review 2026-12-15: the list opened the small peek just seen, so
  // you pulled up again). A pin tap keeps the peek.
  const { openTarget } = selection;
  const handleSelectItem = useCallback(
    (item: DiscoveryItem) => {
      setZoomToPick(true);
      openTarget({ kind: item.kind, id: item.id }, SNAP_FULL);
    },
    [openTarget],
  );

  // Saving is an account action everywhere (detail Lagre, Sveip, Steder):
  // the browse save button asks guests to sign in too instead of saving.
  const { isGuest } = useGuestMode();
  const [signInOpen, setSignInOpen] = useState(false);
  const { toggle: toggleSaved } = saved;
  const handleToggleSave = useCallback(
    (item: DiscoveryItem) =>
      isGuest ? setSignInOpen(true) : toggleSaved(item.markerId),
    [toggleSaved, isGuest],
  );

  // SoftMap cluster tap: expand the browse list.
  const handleClusterPress = useCallback(
    () => setBrowseExpand((n) => n + 1),
    [],
  );

  // Tap on empty map: dismiss the keyboard and collapse the open sheet. It
  // depends on the stable close, not on the selection object (a new object
  // whenever the stack changes), or the memoised map renders again with
  // every map-screen render (review of the speed pass).
  const handleMapPress = useCallback(() => {
    Keyboard.dismiss();
    sheetClose();
  }, [sheetClose]);

  // Read by the mode pills through a ref, so their callback stays stable.
  const sheetDepthRef = useRef(sheetDepth);
  useEffect(() => {
    sheetDepthRef.current = sheetDepth;
  }, [sheetDepth]);
  const handleModeChange = useCallback(
    (m: DiscoveryMode) => {
      // A new mode is a new set of results: an open detail goes and the
      // browse list comes back at its peek with the new count, as Google
      // Maps does with a category chip (walk 4, 2026-12-25: the old place
      // stayed open over the new pins). Outside the transition, so the
      // sheet starts down at once; back then has no sheet left to undo.
      if (sheetDepthRef.current > 0) sheetClose();
      // A transition (0585): the pill strip shows the pick on its own first,
      // then the map, list and pins render the new mode.
      startTransition(() => {
        setDiscoveryMode(m);
        requestFrame("few");
      });
    },
    [setDiscoveryMode, requestFrame, sheetClose],
  );

  // Live with nothing on: over to Trending (M5).
  const showTrending = useCallback(
    () => handleModeChange("trending"),
    [handleModeChange],
  );

  // Posisjon and areas centre between the top controls and the browse
  // sheet's peek.
  const browsePadding = useMemo(
    () => ({
      paddingTop: topH ?? insets.top,
      paddingBottom: browsePeekClearance + 8,
      paddingLeft: 0,
      paddingRight: 0,
    }),
    [topH, insets.top, browsePeekClearance],
  );
  const { flyTo } = camera;

  // Posisjon (R1b, user 2026-11-10: "the location button must take the user
  // to their current location"): fly at once to the best position known,
  // then ease to the fresh fix when it is more than LOCATE_REFINE_M away. With
  // no position at all the camera stays and the Posisjon sheet says why;
  // without permission the sheet asks for it. Never a fly to a default place.
  const flyOnPosition = useCallback(
    () =>
      locateFly((coord, followUp) =>
        flyTo(coord, USER_PUCK.locateZoom, {
          padding: browsePadding,
          followUp,
        }),
      ),
    [flyTo, browsePadding],
  );

  const { locate, request: requestLocation } = location;
  const handleLocationPress = useCallback(async () => {
    const result = await locate(flyOnPosition());
    if (result !== "located") setLocationOpen(true);
  }, [locate, flyOnPosition]);

  const handleRequestLocation = useCallback(async () => {
    const fly = flyOnPosition();
    // The Posisjon sheet closes with the first position, so the user sees
    // the map go there (the fresh fix and the watches can take seconds);
    // without one it stays open with the reason.
    const result = await requestLocation((coord, fresh) => {
      setLocationOpen(false);
      fly(coord, fresh);
    });
    if (result === "located") setLocationOpen(false);
  }, [requestLocation, flyOnPosition]);

  const { selectArea } = location;
  const handleSelectArea = useCallback(
    (a: Parameters<typeof selectArea>[0]) => {
      selectArea(a);
      flyTo(a.coord, 13, { padding: browsePadding });
      setLocationOpen(false);
    },
    [selectArea, flyTo, browsePadding],
  );

  const { filters: applied, setFilters } = filters;
  const handleApplyFilters = useCallback(
    (next: typeof applied) => {
      // "Where?" recenters the map to the chosen area (demo: reuses the
      // manual-area fallback; it does not refilter the mock distances).
      if (next.whereArea && next.whereArea !== applied.whereArea) {
        const area = AREAS.find((a) => a.name === next.whereArea);
        if (area) {
          // The results around the area come into view, not only its
          // centre (walk 2026-12-24: area + dates + price left 16 hits and
          // none in view).
          selectArea(area);
          requestFrame("here");
        }
      } else if (!next.whereArea && applied.whereArea) {
        // Clearing Hvor goes back to your position when the phone may share
        // it (review 2026-12-19, Map #7); without permission it stays put.
        void locate(flyOnPosition());
      } else {
        requestFrame("few");
      }
      setFilters(next);
    },
    [applied, setFilters, selectArea, requestFrame, locate, flyOnPosition],
  );

  return (
    <View
      className="flex-1 bg-background"
      onLayout={handleScreenLayout}
      collapsable={false}
      importantForAccessibility={
        pageUp || searchCovers ? "no-hide-descendants" : "auto"
      }
      accessibilityElementsHidden={pageUp || searchCovers}
    >
      {/* The clock and icons sit on the map, so they follow the basemap,
          not the app theme: dark theme over the day map drew white icons on
          a light map (user 2026-11-28, 0598: "hard to see"). */}
      <StatusBarStyle
        style={canUseMapbox ? (darkBasemap ? "light" : "dark") : "auto"}
      />
      <MapCanvas
        fill
        focusPadding={pinPadding}
        markers={loading ? NO_ITEMS : items}
        selectedMarkerId={selection.selectedMarkerId}
        onSelectMarker={handleSelectMarker}
        onMapPress={handleMapPress}
        onClusterPress={handleClusterPress}
        focusCoord={focusCoord}
        focusZoomIn={zoomToPick}
        styleURL={basemap.url}
        lightPreset={basemap.period}
        terrain={basemap.terrain}
        ornamentBottom={browsePeekClearance + 8}
        darkBasemap={darkBasemap}
        cameraTarget={camera.target}
        center={initialCenter}
        onReady={handleMapReady}
        initialFocus={initialFocus}
        searchActive={filters.query.length > 0}
        frameRequest={frame.n}
        frameGoal={frame.goal}
        onCameraIdle={handleCameraIdle}
      />
      {/* A soft fade behind the status bar, as Google Maps has, so the clock
          and icons read over streets, labels and pins (0598). */}
      <LinearGradient
        pointerEvents="none"
        colors={darkBasemap ? media.statusFadeNight : media.statusFadeDay}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: insets.top + 16,
        }}
      />

      {/* Floating top controls: search + notifications, then discovery modes.
          Gutter is applied per-row so the chip row can scroll edge-to-edge. */}
      <View
        // box-none: the gaps between the rows reach the map.
        pointerEvents="box-none"
        onLayout={handleTopLayout}
        className="absolute top-0 left-0 right-0 gap-2 pb-2"
        style={{ paddingTop: insets.top + 8 }}
      >
        <View className="flex-row items-center gap-2 px-gutter">
          {/* Search bar is a View (not a Pressable) holding two SIBLING
              Pressables — the search opener and the trailing filter icon — so
              the filter button isn't nested inside a button (invalid DOM on
              web). The search opener launches the full-screen overlay, so the
              bar itself never takes focus (no residual keyboard on close). */}
          <View
            className="flex-row items-center flex-1 border rounded-full border-line bg-surface"
            style={barStyle}
          >
            <UIPressable
              accessibilityRole="button"
              accessibilityLabel="Søk steder og opplevelser"
              onPress={() =>
                router.push({
                  pathname: "/search",
                  params: { q: filters.query },
                } as Href)
              }
              className="flex-1"
              // No press effect (user 2026-11-29, 0607: "Remove the tap
              // effect on the map search"): Søk opens in the same frame.
              feedback="none"
              // Text starts where Søk's field starts it, and the magnifier
              // sits where its back arrow does, so the bar stays still as
              // the page fades in (Google Maps' search, user 2026-11-28, 0595).
              contentClassName="flex-row items-center h-full gap-4 pl-3"
            >
              <Icon name="search" size="md" tone="muted" />
              <Text
                numberOfLines={1}
                variant="body"
                tone={filters.query ? "ink" : "muted"}
                className="flex-1"
              >
                {filters.query ||
                  // One short hint at large text (HIG review PHONE-11, 0837).
                  (large ? "Søk steder" : "Søk steder, opplevelser …")}
              </Text>
            </UIPressable>
            {/* A search that holds text can be cleared from the bar (HIG
                review MAP-04, 0849): a sibling of the opener, not inside it. */}
            {filters.query ? (
              <IconButton
                icon="close-circle"
                label="Tøm søk"
                size="sm"
                tone="muted"
                onPress={() => {
                  setMapQuery("");
                  setSubmitted(null);
                }}
              />
            ) : null}
            {/* No divider between search and Filtre (user 2026-11-28,
                0593). Applied filters show only as this number (founder
                2026-11-08: no filter chips on the map). */}
            <MapFilterButton
              filters={filters.filters}
              count={filters.extraCount}
              onPress={() => setFilterOpen(true)}
            />
            {/* Varsler sits inside the search bar, after Filtre (user
                2026-11-28, 0591: "Put the notification bell in the map page
                inside the search"). A divider stays between Filtre and
                Varsler only (user 2026-11-28, 0594). Back inside after 0600 (user
                2026-11-29, 0602: "Put the bell inside the search again"). */}
            <View className="w-px h-6 bg-line" />
            <IconButton
              icon="notifications-outline"
              label="Varsler"
              size="sm"
              tone="ink"
              className="mx-1"
              // A guest has no notices of their own (IJ2).
              badge={isGuest ? 0 : unreadNotifs}
              badgeOn="surface"
              onPress={() => router.push("/notifications" as Href)}
            />
          </View>
        </View>

        <DiscoveryModeTabs mode={discovery.mode} onChange={handleModeChange} />
      </View>

      {/* First visit: tap a pin (D5, once per phone). Below the measured top
          controls, not inside them: topH sizes the camera padding and the
          browse list's full snap, and must not change when the tip shows. */}
      {/* Hidden while a detail sheet is open: the sheet's layer takes the
          tip's taps there (phone and emulator, 0636), and the tip is about
          tapping a pin anyway; it comes back when the sheet closes. */}
      {topH != null && selection.selectedMarkerId == null ? (
        <View
          pointerEvents="box-none"
          className="absolute left-0 right-0"
          style={{ top: topH }}
        >
          <MapPinHint />
        </View>
      ) : null}

      {/* Map tools (layer + location) docked bottom-right. Historically these
          lived in the top cluster because floating buttons over the BOTTOM of
          the native Mapbox map could miss taps on Android; they sit above the
          canvas (sibling, elevated) and need native-build verification (NV). */}
      <View
        pointerEvents="box-none"
        className="absolute bottom-0 right-0 items-end gap-2 px-gutter"
        style={{
          // The tab bar already covers the bottom inset inside a tab screen.
          paddingBottom: 12 + browsePeekClearance,
          zIndex: 0,
        }}
      >
        {/* No position label above Kartlag (user 2026-11-29, 0603: "Remove
            the my position text above the map layer icon"). */}
        <IconButton
          icon="layers-outline"
          label="Kartlag"
          variant="floating"
          size="lg"
          onPress={() => setLayerOpen(true)}
        />
        <IconButton
          icon={
            location.status === "granted" && cameraOnMe
              ? "locate"
              : "locate-outline"
          }
          selected={location.status === "granted" && cameraOnMe}
          busy={location.locating}
          label="Posisjon"
          variant="floating"
          size="lg"
          onPress={handleLocationPress}
        />
      </View>

      {/* Slow load (> 2 s): a loader over the map; shorter loads show only
          the skeleton in the browse sheet. */}
      {loadPhase === "loader" ? (
        <View
          pointerEvents="box-none"
          className="absolute inset-0 items-center justify-center"
        >
          <Loader label="Laster steder …" variant="pill" />
        </View>
      ) : null}

      {/* Error / offline overlay — recoverable via retry */}
      {errored ? (
        <MapStateCard dim>
          <ErrorState
            fill={false}
            illustration={<Illustration name="offline" width={128} />}
            title="Frakoblet"
            message="Fant ikke steder. Sjekk tilkoblingen og prøv igjen."
            actionLabel="Prøv igjen"
            onAction={retry}
          />
        </MapStateCard>
      ) : null}

      {/* Empty overlay — no results for the current mode/filters. */}
      {noResults ? (
        <MapEmptyCard
          mode={discovery.mode}
          message={discovery.emptyMessage}
          onReset={filters.reset}
          onTrending={showTrending}
          filters={applied}
          query={filters.query}
          hiddenBySearch={discovery.hiddenBySearch}
          onApplyFilters={handleApplyFilters}
          onClearQuery={clearMapQuery}
        />
      ) : null}

      <MapFilterSheet
        visible={filterOpen}
        filters={filters.filters}
        query={filters.query}
        mode={discovery.mode}
        savedIds={saved.savedIds}
        onClose={() => setFilterOpen(false)}
        onApply={handleApplyFilters}
      />
      <SignInPrompt
        visible={signInOpen}
        onClose={() => setSignInOpen(false)}
        action="lagre"
      />
      <MapLayerSheet
        visible={layerOpen}
        active={styleKey}
        auto={styleAuto}
        mapType={mapType}
        onClose={() => setLayerOpen(false)}
        onSelect={selectStyle}
        onEnableAuto={enableAuto}
        onSelectType={setMapType}
      />
      <MapLocationSheet
        visible={locationOpen}
        onClose={() => setLocationOpen(false)}
        status={location.status}
        areaLabel={location.areaLabel}
        selectedAreaName={location.area?.name ?? null}
        onRequest={handleRequestLocation}
        onSelectArea={handleSelectArea}
      />
      {/* "Nytt i ThirdPlace" once after an update (Phase 18). */}
      <WhatsNewOnFocus />
      {/* Persistent Google-Maps-style peek: city + weather header, drag up for
          the Airbnb list of the active mode. Rendered BEFORE the detail sheet so
          it sits behind it — while a marker detail is open the sheet collapses
          to its peek (never below) and the detail, on top, covers it. */}
      {sheetsMounted && !errored ? (
        <MapBrowseSheet
          detailPosition={detailPosition}
          items={loading ? NO_ITEMS : items}
          loading={loading}
          loadingSlow={loadPhase === "loader"}
          selectedMarkerId={selection.selectedMarkerId}
          onSelect={handleSelectItem}
          isSaved={saved.isSaved}
          onToggleSave={handleToggleSave}
          emptyMessage={discovery.emptyMessage}
          areaLabel={location.areaLabel}
          query={searchQuery}
          weather={MOCK_WEATHER}
          hidden={selection.sheetStack.length > 0}
          expandSignal={browseExpand}
          onPeekHeight={setPeekH}
          onAreaPress={openLocationSheet}
          listKey={browseListKey}
          fullHeight={browseFullH}
          screenHeight={screenH}
        />
      ) : null}

      {/* Always mounted (0384): closed, the page sheet waits at the app root,
          so a marker tap only slides it up. Its closed body sits below the
          screen in box-none containers: taps reach the map's buttons. */}
      {sheetsMounted ? (
        <MapDetailSheet
          ref={detailRef}
          position={detailPosition}
          onPageChange={handlePageChange}
          onCollapse={handleCollapse}
          stack={selection.sheetStack}
          openIndex={selection.openIndex}
          openNonce={selection.openNonce}
          push={selection.push}
          onBack={selection.back}
          onClose={selection.close}
        />
      ) : null}
    </View>
  );
}
