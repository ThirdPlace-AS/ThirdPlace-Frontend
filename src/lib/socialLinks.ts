import type { IconName } from "@/components/ui";

// Links to someone's other profiles (user 2026-12-18, 0870: «display links to
// other social media profiles in the profile page in an interesting way»).
// You type your username per network in Rediger profil; every person page
// shows them as a row of pills, each with the network's logo and the
// @username, opening the profile in its app or the browser. Nothing is
// checked against the networks (BLOCKED_CONTRACT_GAP: no account linking).

export type SocialKey =
  | "instagram"
  | "tiktok"
  | "snapchat"
  | "x"
  | "facebook"
  | "linkedin"
  | "youtube";

export type SocialLinks = Partial<Record<SocialKey, string>>;

export const SOCIAL_NETWORKS: readonly {
  key: SocialKey;
  label: string;
  icon: IconName;
  url: (handle: string) => string;
}[] = [
  {
    key: "instagram",
    label: "Instagram",
    icon: "logo-instagram",
    url: (h) => `https://www.instagram.com/${h}`,
  },
  {
    key: "tiktok",
    label: "TikTok",
    icon: "logo-tiktok",
    url: (h) => `https://www.tiktok.com/@${h}`,
  },
  {
    key: "snapchat",
    label: "Snapchat",
    icon: "logo-snapchat",
    url: (h) => `https://www.snapchat.com/add/${h}`,
  },
  {
    key: "x",
    label: "X",
    icon: "logo-x",
    url: (h) => `https://x.com/${h}`,
  },
  {
    key: "facebook",
    label: "Facebook",
    icon: "logo-facebook",
    url: (h) => `https://www.facebook.com/${h}`,
  },
  {
    key: "linkedin",
    label: "LinkedIn",
    icon: "logo-linkedin",
    url: (h) => `https://www.linkedin.com/in/${h}`,
  },
  {
    key: "youtube",
    label: "YouTube",
    icon: "logo-youtube",
    url: (h) => `https://www.youtube.com/@${h}`,
  },
];

/** What a username field holds, as a username: no @, no spaces, and a
 *  pasted profile link cut to its last part. Empty when nothing is left. */
export function cleanHandle(raw: string): string {
  let h = raw.trim();
  if (/^https?:\/\//i.test(h) || /^www\./i.test(h)) {
    const path = h.replace(/^https?:\/\//i, "").split(/[?#]/)[0] ?? "";
    const parts = path.split("/").filter(Boolean);
    h = parts.length > 1 ? (parts[parts.length - 1] ?? "") : "";
  }
  return h.replace(/^@+/, "").replace(/\s+/g, "").slice(0, 60);
}

/** The filled-in networks, in SOCIAL_NETWORKS' order. */
export function socialEntries(links: SocialLinks | undefined) {
  return SOCIAL_NETWORKS.flatMap((n) => {
    const handle = cleanHandle(links?.[n.key] ?? "");
    return handle ? [{ ...n, handle, href: n.url(handle) }] : [];
  });
}

/** Two sets of links are the same (Rediger profil's leave guard). */
export function sameSocials(a: SocialLinks, b: SocialLinks): boolean {
  return SOCIAL_NETWORKS.every(
    (n) => cleanHandle(a[n.key] ?? "") === cleanHandle(b[n.key] ?? ""),
  );
}
