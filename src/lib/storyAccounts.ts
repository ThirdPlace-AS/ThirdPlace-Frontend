import type { ImageSourcePropType } from "react-native";

import {
  OWNED_COMMUNITY_IDS,
  OWNED_ENTERPRISE_IDS,
  communities,
  OWNED_ORGANIZATION_IDS,
  enterprises,
  groupById,
  organizations,
  placeById,
} from "@/fixtures";
import { useCreatedVersion } from "@/fixtures/created";
import { useActiveBusinessId } from "@/lib/activeAccount";
import { myGroups, useMyGroupIds } from "@/lib/groupMembership";
import { photoSource, useMyProfile } from "@/lib/myProfile";
import { isNewAccount } from "@/lib/newAccount";
import { ownedBusinesses, useOwnedBusinesses } from "@/lib/ownedBusinesses";
import {
  communityOwner,
  enterpriseOwner,
  groupOwner,
  ME,
  placeOwner,
  storyOwner,
  type Story,
} from "@/lib/stories";

// Who you can post a story as (user 2026-12-19: «Let businesses and groups
// post stories too»): yourself, each business you run (it posts as its
// place page, the same businesses the account switcher and Arbeidsflate
// list), each organisation you run (2026-12-19: «Let organisations post
// stories too»; posts as its place, `OWNED_ORGANIZATION_IDS`, MOCK),
// the enterprise you run (its own page, `OWNED_ENTERPRISE_IDS`, MOCK) and
// each group you are in (user 2026-12-19: «Let members post»;
// joined, or made in Legg til and not left). BLOCKED_CONTRACT_GAP: no role
// or entitlement contract says who may post for a page; this uses only the
// ownership and membership the fixtures already know (an organisation's
// members are not offered: the app has no organisation membership).
// Deleting: a business's or an organisation's runner and a group's creator delete any of its
// stories; a member deletes only what they posted (`postedBy`).

export type StoryAccount = {
  ownerId: string;
  name: string;
  photo?: ImageSourcePropType;
  /** What the account is, under its name in «Del som». */
  kind:
    | "Deg"
    | "Bedrift"
    | "Organisasjon"
    | "Enterprise"
    | "Fellesskap"
    | "Gruppe";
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
  if (!isNewAccount())
    for (const o of organizations) {
      if (!OWNED_ORGANIZATION_IDS.includes(o.id)) continue;
      const id = placeOwner(o.placeId);
      const info = storyOwner(id);
      if (info && !accounts.some((a) => a.ownerId === id))
        accounts.push({
          ownerId: id,
          name: info.name,
          photo: info.photo,
          kind: "Organisasjon",
        });
    }
  // The enterprise you run posts as its own page (2026-12-19, MOCK
  // `OWNED_ENTERPRISE_IDS`, none for a new account).
  if (!isNewAccount())
    for (const e of enterprises) {
      if (!OWNED_ENTERPRISE_IDS.includes(e.id)) continue;
      const id = enterpriseOwner(e.id);
      const info = storyOwner(id);
      if (info)
        accounts.push({
          ownerId: id,
          name: info.name,
          photo: info.photo,
          kind: "Enterprise",
        });
    }
  // The community you run posts as its own page (2026-12-19, MOCK
  // `OWNED_COMMUNITY_IDS`, none for a new account).
  if (!isNewAccount())
    for (const c of communities) {
      if (!OWNED_COMMUNITY_IDS.includes(c.id)) continue;
      const id = communityOwner(c.id);
      const info = storyOwner(id);
      if (info)
        accounts.push({
          ownerId: id,
          name: info.name,
          photo: info.photo,
          kind: "Fellesskap",
        });
    }
  for (const g of myGroups()) {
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

/** Whether you may post as this owner. */
export function canPostAs(ownerId: string): boolean {
  return ownerId === ME || pageAccounts().some((a) => a.ownerId === ownerId);
}

/** Whether you may delete this story: your own, one you posted as a page,
 *  or any of a business's you run or a group's you made. */
export function canDeleteStory(story: Story): boolean {
  if (story.ownerId === ME || story.postedBy === ME) return true;
  if (story.ownerId.startsWith("group."))
    return groupById(story.ownerId.slice(6))?.mine === true;
  return canPostAs(story.ownerId);
}

/** The same, re-rendering when membership or your pages change. */
export function useCanDeleteStory(story: Story | undefined): boolean {
  useOwnedBusinesses();
  useCreatedVersion();
  useMyGroupIds();
  return story !== undefined && canDeleteStory(story);
}

/** «Del som»: you first, then the businesses you run, then your groups. */
export function useStoryAccounts(): StoryAccount[] {
  const me = useMyProfile();
  useOwnedBusinesses();
  useCreatedVersion();
  useMyGroupIds();
  return [
    { ownerId: ME, name: me.name, photo: photoSource(me.avatar), kind: "Deg" },
    ...pageAccounts(),
  ];
}

/** The same check as a hook, re-rendering when a page is added. */
export function useCanPostAs(ownerId: string | undefined): boolean {
  useOwnedBusinesses();
  useCreatedVersion();
  useMyGroupIds();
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
