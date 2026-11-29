import {
  OWNED_BUSINESS_IDS,
  businessById,
  type MockBusiness,
} from "@/fixtures";
import {
  createdBusinessIds,
  isCreatedBusiness,
  organizationName,
  useCreatedVersion,
} from "@/fixtures/created";
import { useActiveBusinessId } from "@/lib/activeAccount";
import { isNewAccount, useIsNewAccount } from "@/lib/newAccount";

// The businesses the signed-in person runs (onboarding review 2026-11-29,
// 0638). The returning demo person runs the fixture ones (b1–b4); a new
// account runs only what it set up in business onboarding or Lokasjoner.
// The account switcher, Settings' Koblede kontoer and Arbeidsflate read
// this instead of `businesses[0]`.

export function ownedBusinesses(): MockBusiness[] {
  const ids = [
    ...(isNewAccount() ? [] : OWNED_BUSINESS_IDS),
    ...createdBusinessIds(),
  ];
  return ids
    .map((id) => businessById(id))
    .filter((b): b is MockBusiness => !!b);
}

/** The same, re-rendering when one is added or a new account starts. */
export function useOwnedBusinesses(): MockBusiness[] {
  useCreatedVersion();
  useIsNewAccount();
  return ownedBusinesses();
}

/** The account the switcher and Arbeidsflate show: an organisation (Enterprise
 *  onboarding) or the first business. */
export type BusinessAccount = {
  business: MockBusiness;
  /** The organisation's name for Enterprise, else the business's. */
  title: string;
  kind: "Bedrift" | "Enterprise";
  /** Set up in onboarding this session: waiting on verification, nothing
   *  published or measured yet. */
  isNew: boolean;
};

export function useBusinessAccount(): BusinessAccount | null {
  const owned = useOwnedBusinesses();
  const activeId = useActiveBusinessId();
  const business = owned.find((b) => b.id === activeId) ?? owned[0];
  if (!business) return null;
  const org = organizationName();
  return {
    business,
    title: org ?? business.name,
    kind: org ? "Enterprise" : "Bedrift",
    isNew: isCreatedBusiness(business.id),
  };
}
