// Menus for cafés, bars and restaurants (user 2026-11-10: "We need to have a
// meny section in the map details sheet for restaurants, cafes and bars").
// One generic model (MASTER_SPEC's venue menus contract): offerings →
// sections → items, prices in minor units and never guessed, labels from a
// controlled list. The place page shows a Meny section, the menu page all of
// it.
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import {
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import {
  fromPrice,
  MenuSection,
  menuHref,
  menuItemLabel,
  offeringIndex,
} from "@/components/place/MenuSection";
import { PlacePage } from "@/components/place/PlacePage";
import MenuScreen, {
  filterLabels,
  filterSections,
  MENU_FOOTNOTE,
} from "@/features/place/MenuScreen";
import { placeById, places } from "@/fixtures";
import { LIBRARY } from "@/fixtures/images";
import {
  MENU_ITEM_IMAGES,
  MENU_LABELS,
  isMenuVenue,
  item,
  menuForPlace,
  menuItemImage,
  menus,
  servesFoodOrDrink,
  sized,
} from "@/fixtures/menus";
import { formatMoney } from "@/lib/format";

const mockPush = jest.fn();
let mockParams: { id?: string; offering?: string } = {};
jest.mock("expo-router", () => ({
  router: {
    push: (h: unknown) => mockPush(h),
    back: jest.fn(),
    replace: jest.fn(),
    canGoBack: () => true,
  },
  useLocalSearchParams: () => mockParams,
  // The photo viewer's status bar style registers on focus.
  useFocusEffect: () => {},
}));

const METRICS = {
  frame: { x: 0, y: 0, width: 360, height: 640 },
  insets: { top: 24, left: 0, right: 0, bottom: 0 },
};
function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <SafeAreaProvider initialMetrics={METRICS}>{children}</SafeAreaProvider>
  );
}

afterEach(() => {
  mockPush.mockClear();
  mockParams = {};
});

describe("menu prices", () => {
  it("read as kroner, with øre only when there are any", () => {
    expect(formatMoney({ amountMinor: 4200, currency: "NOK" })).toBe("42 kr");
    expect(formatMoney({ amountMinor: 14950, currency: "NOK" })).toBe(
      "149,50 kr",
    );
    expect(formatMoney({ amountMinor: 109500, currency: "NOK" })).toBe(
      `1${String.fromCharCode(0xa0)}095 kr`,
    );
  });

  it("are never guessed: an item without a price has none", () => {
    expect(item("Dagens kake").price).toBeUndefined();
    expect(item("Kaffe", 42).price).toEqual({
      amountMinor: 4200,
      currency: "NOK",
    });
    expect(
      sized("Husets rødvin", [
        ["Glass", 129],
        ["Flaske", 590],
      ]).variants?.map((v) => v.price.amountMinor),
    ).toEqual([12900, 59000]);
  });
});

describe("the menu fixtures", () => {
  it("belong to cafés, bars and restaurants that exist", () => {
    for (const m of menus) {
      const p = placeById(m.placeId);
      expect(p).toBeDefined();
      // By what the place says it is, not because it has a menu.
      expect(servesFoodOrDrink(p!)).toBe(true);
    }
    expect(new Set(menus.map((m) => m.placeId)).size).toBe(menus.length);
  });

  it("are whole: offerings, sections and items, each named once", () => {
    for (const m of menus) {
      expect(m.offerings.length).toBeGreaterThan(0);
      const offerings = m.offerings.map((o) => o.name);
      expect(new Set(offerings).size).toBe(offerings.length);
      for (const o of m.offerings) {
        expect(o.sections.length).toBeGreaterThan(0);
        for (const s of o.sections) {
          expect(s.title.trim()).not.toBe("");
          expect(s.items.length).toBeGreaterThan(0);
          const names = s.items.map((i) => i.name);
          expect(new Set(names).size).toBe(names.length);
        }
      }
    }
  });

  it("price in whole øre, carry only known labels, and read like a person", () => {
    for (const m of menus)
      for (const o of m.offerings)
        for (const s of o.sections)
          for (const i of s.items) {
            const prices = [
              ...(i.price ? [i.price] : []),
              ...(i.variants ?? []).map((v) => v.price),
            ];
            for (const p of prices) {
              expect(Number.isInteger(p.amountMinor)).toBe(true);
              expect(p.amountMinor).toBeGreaterThan(0);
              expect(p.currency).toBe("NOK");
            }
            for (const l of i.labels ?? [])
              expect(MENU_LABELS as readonly string[]).toContain(l);
            for (const text of [i.name, i.description ?? "", i.note ?? ""])
              expect(text).not.toMatch(/ — /);
          }
  });

  it("every café, bar, pub, bakery, tea room and restaurant has a menu", () => {
    const venues = places.filter((p) => servesFoodOrDrink(p));
    expect(venues.filter((p) => !menuForPlace(p.id)).map((p) => p.id)).toEqual(
      [],
    );
    // The three legacy ones, the catalogue's 22 (0372–0373) and the eight
    // restaurants (0374).
    expect(venues.length).toBe(33);
    expect(venues.filter((p) => p.id.startsWith("p-rest-"))).toHaveLength(8);
    expect(menus.length).toBe(venues.length);
    // Of the legacy places, only the two cafés and the wine bar serve food or
    // drink (0371 gave the others categories that say what they are).
    expect(venues.filter((p) => /^p\d+$/.test(p.id)).map((p) => p.id)).toEqual([
      "p1",
      "p2",
      "p3",
    ]);
  });

  it("put a price on every item, or say why there is none", () => {
    // Never a guessed price: an item without one says why (the dog café's
    // free water bowl, the courses of a tasting menu with one price).
    const unpriced: string[] = [];
    for (const m of menus)
      for (const o of m.offerings)
        for (const s of o.sections)
          for (const i of s.items)
            if (!i.price && !i.variants) {
              expect(i.note).toBeTruthy();
              unpriced.push(i.name);
            }
    expect(unpriced).toContain("Vannskål");
    expect(unpriced.length).toBe(6);
  });
});

describe("which places are menu venues", () => {
  const venue = (
    kind: "bedrift" | "organisasjon" | "byrom",
    category: string,
  ) => isMenuVenue({ id: "x", kind, category });

  it("cafés, bars, pubs, bakeries and restaurants", () => {
    for (const c of [
      "Kafé",
      "Bokcafé",
      "Hundekafé",
      "Vinbar",
      "Pingpongbar",
      "Pub",
      "Bakeri",
      "Bryggeri",
      "Tesalong",
      "Restaurant",
    ])
      expect(venue("bedrift", c)).toBe(true);
  });

  it("not clubs, parks or a promenade", () => {
    expect(venue("organisasjon", "Kaffeklubb")).toBe(false);
    expect(venue("organisasjon", "Bakelag")).toBe(false);
    expect(venue("byrom", "Bryggepromenade")).toBe(false);
    expect(venue("byrom", "Park")).toBe(false);
    expect(venue("bedrift", "Verksted")).toBe(false);
  });
});

describe("the Meny section", () => {
  it("shows the first offering's items and opens the whole menu", () => {
    const nav = jest.fn();
    render(<MenuSection place={placeById("p1")!} onNavigate={nav} />, {
      wrapper,
    });
    expect(screen.getByRole("header", { name: "Meny" })).toBeTruthy();
    expect(screen.getByText("Espresso")).toBeTruthy();
    expect(screen.getByText("42 kr")).toBeTruthy();
    // Four items, then the button.
    expect(screen.queryByText("Iskaffe")).toBeNull();
    fireEvent.press(screen.getByText("Vis hele menyen"));
    expect(nav).toHaveBeenCalledWith("/place/p1/menu");
  });

  it("switches between offerings, and the page opens on the one chosen", () => {
    const nav = jest.fn();
    render(<MenuSection place={placeById("p1")!} onNavigate={nav} />, {
      wrapper,
    });
    fireEvent.press(screen.getByRole("radio", { name: "Frokost" }));
    expect(screen.getByText("Eggerøre på toast")).toBeTruthy();
    expect(screen.getByText("Hverdager 07–11 · Helg 09–12")).toBeTruthy();
    expect(screen.queryByText("Espresso")).toBeNull();
    fireEvent.press(screen.getByText("Vis hele menyen"));
    expect(nav).toHaveBeenCalledWith("/place/p1/menu?offering=1");
    screen.unmount();
    mockParams = { id: "p1", offering: "1" };
    render(<MenuScreen />, { wrapper });
    expect(
      screen.getByRole("radio", { name: "Frokost" }).props.accessibilityState,
    ).toMatchObject({ checked: true });
    expect(screen.getByText("Eggerøre på toast")).toBeTruthy();
  });

  it("a page link naming no offering, or one that isn't there, opens the first", () => {
    expect(offeringIndex(undefined, 3)).toBe(0);
    expect(offeringIndex("2", 3)).toBe(2);
    expect(offeringIndex("3", 3)).toBe(0);
    expect(offeringIndex("x", 3)).toBe(0);
    expect(menuHref("p1")).toBe("/place/p1/menu");
    expect(menuHref("p1", 2)).toBe("/place/p1/menu?offering=2");
  });

  it("says why an item has no price, even in the short preview", () => {
    render(
      <MenuSection
        place={placeById("p-rest-kokkebenken")!}
        onNavigate={jest.fn()}
      />,
      { wrapper },
    );
    // The tasting menu has one price; its first course says it is part of it.
    expect(
      screen.getByText(`Ti små retter 1${String.fromCharCode(0xa0)}095 kr`),
    ).toBeTruthy();
    expect(screen.getByText("Rå kamskjell med eple og pepperrot")).toBeTruthy();
    expect(screen.getByText("Del av smaksmenyen")).toBeTruthy();
  });

  it("says so for a café without a menu, and is absent elsewhere", () => {
    render(
      <MenuSection
        place={{ id: "new-cafe", kind: "bedrift", category: "Kafé" }}
        onNavigate={jest.fn()}
      />,
      { wrapper },
    );
    expect(screen.getByText("Menyen er ikke lagt ut ennå.")).toBeTruthy();
    expect(screen.queryByText("Vis hele menyen")).toBeNull();
    screen.unmount();
    render(<MenuSection place={placeById("p4")!} onNavigate={jest.fn()} />, {
      wrapper,
    });
    expect(screen.queryByText("Meny")).toBeNull();
  });

  it("sits on a café's page and not on a workshop's", () => {
    render(<PlacePage place={placeById("p1")!} onNavigate={jest.fn()} />, {
      wrapper,
    });
    expect(screen.getByRole("header", { name: "Meny" })).toBeTruthy();
    screen.unmount();
    render(<PlacePage place={placeById("p4")!} onNavigate={jest.fn()} />, {
      wrapper,
    });
    expect(screen.queryByRole("header", { name: "Meny" })).toBeNull();
  });
});

describe("the menu page", () => {
  it("lists every section of an offering, sizes, labels and the note", () => {
    mockParams = { id: "p3" };
    render(<MenuScreen />, { wrapper });
    expect(screen.getByText(placeById("p3")!.name)).toBeTruthy();
    expect(screen.getByRole("header", { name: "Musserende" })).toBeTruthy();
    expect(screen.getByRole("header", { name: "Rødt" })).toBeTruthy();
    expect(screen.getAllByText("Glass 145 kr · Flaske 690 kr").length).toBe(2);
    expect(screen.getAllByText("Alkoholfri").length).toBeGreaterThan(0);
    expect(screen.getByText(MENU_FOOTNOTE)).toBeTruthy();
    fireEvent.press(screen.getByRole("radio", { name: "Småretter" }));
    expect(screen.getByText("Burrata")).toBeTruthy();
    expect(screen.getByText("Til deling")).toBeTruthy();
  });

  it("reads each item whole to a screen reader", () => {
    const burrata = menuForPlace("p3")!.offerings[1]!.sections[0]!.items.find(
      (i) => i.name === "Burrata",
    )!;
    expect(menuItemLabel(burrata)).toBe(
      "Burrata. 169 kr. Med grillet fersken og basilikum. Vegetar, Glutenfri",
    );
  });

  it("handles a place without a menu and an unknown place", () => {
    mockParams = { id: "p4" };
    render(<MenuScreen />, { wrapper });
    expect(screen.getByText("Menyen er ikke lagt ut ennå.")).toBeTruthy();
    screen.unmount();
    mockParams = { id: "nope" };
    render(<MenuScreen />, { wrapper });
    expect(screen.getByText("Fant ikke stedet.")).toBeTruthy();
  });
});

describe("menu item photos (0456)", () => {
  const itemNames = new Set(
    menus.flatMap((m) =>
      m.offerings.flatMap((o) =>
        o.sections.flatMap((s) => s.items.map((i) => i.name)),
      ),
    ),
  );
  const entries = Object.entries(MENU_ITEM_IMAGES);

  it("names only real menu items and real library photos", () => {
    for (const [name, key] of entries) {
      expect(itemNames.has(name)).toBe(true);
      expect(key && key in LIBRARY).toBe(true);
    }
  });

  it("covers at least 50 items", () => {
    expect(entries.length).toBeGreaterThanOrEqual(50);
  });

  it("looks an item up by its name and leaves others without one", () => {
    expect(menuItemImage({ name: "Cappuccino" })).toBe("menu-cappuccino");
    expect(menuItemImage({ name: "Ingen slik rett" })).toBeUndefined();
  });
});

describe("menu thumbnails (0458)", () => {
  const p1Items = menuForPlace("p1")!.offerings[0]!.sections.flatMap(
    (s) => s.items,
  );
  const shot = p1Items.find((i) => menuItemImage(i));
  const bare = p1Items.find((i) => !menuItemImage(i));

  it("show a thumbnail for a photographed item and none for the others", () => {
    expect(shot).toBeTruthy();
    expect(bare).toBeTruthy();
    mockParams = { id: "p1" };
    render(<MenuScreen />, { wrapper });
    expect(
      screen.getByRole("imagebutton", { name: `Vis bilde av ${shot!.name}` }),
    ).toBeTruthy();
    expect(
      screen.queryByRole("imagebutton", { name: `Vis bilde av ${bare!.name}` }),
    ).toBeNull();
    // The item still reads whole to a screen reader beside its thumbnail.
    expect(screen.getByLabelText(menuItemLabel(shot!))).toBeTruthy();
  });

  it("a tapped thumbnail opens the menu's photo viewer", () => {
    mockParams = { id: "p1" };
    render(<MenuScreen />, { wrapper });
    expect(screen.queryByLabelText("Bilder fra menyen")).toBeNull();
    fireEvent.press(
      screen.getByRole("imagebutton", { name: `Vis bilde av ${shot!.name}` }),
      { currentTarget: null },
    );
    expect(screen.getByLabelText("Bilder fra menyen")).toBeTruthy();
  });
});

// After Wolt, Uber Eats and Deliveroo (2026-12-19): the sections stick in a
// row that scrolls to them, the venue's labels filter the items, and a
// sized item says "fra …" in the short preview.
describe("the menu page's section row and filter (0901)", () => {
  // A venue whose first offering has several sections and labelled items.
  const venue = menus.find((m) => {
    const o = m.offerings[0];
    return (
      o &&
      o.sections.length > 2 &&
      filterLabels(o).length > 0 &&
      placeById(m.placeId)
    );
  });
  if (!venue) throw new Error("no venue with sections and labels");
  const offering = venue.offerings[0]!;

  it("lists every section in the row, the first lit, and a tap lights its own", () => {
    mockParams = { id: venue.placeId };
    render(<MenuScreen />, { wrapper });
    const row = screen.getByLabelText("Deler av menyen");
    const titles = offering.sections.map((s) => s.title);
    for (const t of titles)
      expect(within(row).getByRole("button", { name: t })).toBeTruthy();
    const second = within(row).getByRole("button", { name: titles[1]! });
    expect(
      within(row).getByRole("button", { name: titles[0]! }).props
        .accessibilityState?.selected,
    ).toBe(true);
    fireEvent.press(second);
    expect(
      within(row).getByRole("button", { name: titles[1]! }).props
        .accessibilityState?.selected,
    ).toBe(true);
  });

  it("offers only the labels its items carry, never the nut warning", () => {
    const labels = filterLabels(offering);
    expect(labels).not.toContain("Inneholder nøtter");
    for (const l of labels)
      expect(
        offering.sections.some((s) =>
          s.items.some((it) => it.labels?.includes(l)),
        ),
      ).toBe(true);
    // In the labels' own order.
    expect(labels).toEqual(MENU_LABELS.filter((l) => labels.includes(l)));
  });

  it("narrows the items to the picked labels, and back", () => {
    mockParams = { id: venue.placeId };
    render(<MenuScreen />, { wrapper });
    const label = filterLabels(offering)[0]!;
    const all = offering.sections.flatMap((s) => s.items);
    const kept = all.filter((it) => it.labels?.includes(label));
    const dropped = all.find((it) => !it.labels?.includes(label));
    const box = screen.getByRole("checkbox", { name: label });
    fireEvent.press(box);
    expect(
      screen.getByRole("checkbox", { name: label }).props.accessibilityState
        ?.checked,
    ).toBe(true);
    for (const it of kept)
      expect(
        screen.getAllByLabelText(menuItemLabel(it)).length,
      ).toBeGreaterThan(0);
    if (dropped)
      expect(screen.queryByLabelText(menuItemLabel(dropped))).toBeNull();
    // Sections left with nothing drop out of the page and the row.
    expect(
      filterSections(offering, [label]).every((s) => s.items.length > 0),
    ).toBe(true);
    fireEvent.press(screen.getByRole("checkbox", { name: label }));
    if (dropped)
      expect(
        screen.getAllByLabelText(menuItemLabel(dropped)).length,
      ).toBeGreaterThan(0);
  });

  it("says so when no item carries every picked label", () => {
    const none = filterSections(offering, [...MENU_LABELS]);
    expect(none).toEqual([]);
  });
});

describe("sized items (0901)", () => {
  it("say fra and the lowest price where a price would stand", () => {
    const two = sized("Latte", [
      ["Liten", 52],
      ["Stor", 58],
    ]);
    expect(fromPrice(two)).toBe(`fra ${formatMoney(two.variants![0]!.price)}`);
    // One size keeps its own line; a priced item has its price.
    expect(
      fromPrice(sized("Smaksmeny", [["Ti små retter", 1095]])),
    ).toBeUndefined();
    expect(fromPrice(item("Bolle", 45))).toBeUndefined();
  });
});
