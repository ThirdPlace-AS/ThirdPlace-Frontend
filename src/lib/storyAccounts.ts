import type { ImageSourcePropType } from "react-native";

import { placeById } from "@/fixtures";
import { createdGroups, useCreatedVersion } from "@/fixtures/created";
import { useActiveBusinessId } from "@/lib/activeAccount";
import { photoSource, useMyProfile } from "@/lib/myProfile";
import { ownedBusinesses, useOwnedBusinesses } from "@/lib/ownedBusinesses";
import { groupOwner, ME, placeOwner, storyOwner } from "@/lib/stories";

// Who you can post a story as (user 2026-12-19: «Let businesses and groups
// post stories too»): yourself, each business you run (it posts as its
// place page, the same businesses the account switcher and Arbeidsflate
// list) and each group you made in Legg til. BLOCKED_CONTRACT_GAP: no
// role or entitlement contract says who may post for a page; this uses
// only the ownership the fixtures already know. Group members, a group's
// other admins and organisations you belong to are not offered (no such
// role exists in the app).

export type StoryAccount = {
  ownerId: string;
  name: string;
  photo?: ImageSourcePropType;
  /** What the account is, under its name in «Del som». */
  kind: "Deg" | "Bedrift" | "Gruppe";
};

function pageAccounts(): StoryAccount[] {
  const accounts: StoryAccount[] = [];
  for (const b of ownedBusinesses()) {
    const id = placeOwner(b.placeId);
    const info = placeById(b.placeId) ? storyOwner(id) : undefined;
    if (info && !accounts.some((a) => a.ownerId === id))
      accounts.push({
        ownerId: id,
        name: info.name,
        photo: info.photo,
        kind: "Bedrift",
      });
  }
  for (const g of createdGroups()) {
    const info = storyOwner(groupOwner(g.id));
    if (info)
      accounts.push({
        ownerId: groupOwner(g.id),
        name: info.name,
        photo: info.photo,
        kind: "Gruppe",
      });
  }
  return accounts;
}

/** Whether you may post as (and delete the stories of) this owner. */
export function canPostAs(ownerId: string): boolean {
  return ownerId === ME || pageAccounts().some((a) => a.ownerId === ownerId);
}

/** «Del som»: you first, then the businesses you run, then your groups. */
export function useStoryAccounts(): StoryAccount[] {
  const me = useMyProfile();
  useOwnedBusinesses();
  useCreatedVersion();
  return [
    { ownerId: ME, name: me.name, photo: photoSource(me.avatar), kind: "Deg" },
    ...pageAccounts(),
  ];
}

/** The same check as a hook, re-rendering when a page is added. */
export function useCanPostAs(ownerId: string | undefined): boolean {
  useOwnedBusinesses();
  useCreatedVersion();
  return ownerId !== undefined && canPostAs(ownerId);
}

/** The account «Del som» starts on: the one asked for (a page's +), else
 *  the business you have switched to, else you. */
export function useDefaultStoryAccount(asked: string | undefined): string {
  const accounts = useStoryAccounts();
  const activeId = useActiveBusinessId();
  if (asked && accounts.some((a) => a.ownerId === asked)) return asked;
  const active = ownedBusinesses().find((b) => b.id === activeId);
  return active ? placeOwner(active.placeId) : ME;
}
