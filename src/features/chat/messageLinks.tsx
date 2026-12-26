// Links in a chat message (controls review 2026-12-24 item 79): a shared
// «thirdplace.app/…» link opens its page in the app (the system hands such a
// path to Expo Router unchanged, app/+native-intent.tsx), any other web
// address opens in the browser. Plain text stays plain.
import { router, type Href } from "expo-router";
import { Linking } from "react-native";

import { Text, type TextProps } from "@/components/ui";

// thirdplace.app/…, http(s)://… and www.… up to the next space; a trailing
// full stop, comma or bracket belongs to the sentence, not the link.
const LINK = /((?:https?:\/\/|www\.)[^\s]+|thirdplace\.app\/[^\s]+)/gi;
const TRAIL = /[.,;:!?)»”'"]+$/;

export type MessagePart = { text: string; link?: string };

/** The message split into text and links, in order. */
export function messageParts(text: string): MessagePart[] {
  const parts: MessagePart[] = [];
  let at = 0;
  for (const m of text.matchAll(LINK)) {
    const start = m.index ?? 0;
    const raw = m[0];
    const link = raw.replace(TRAIL, "");
    if (start > at) parts.push({ text: text.slice(at, start) });
    parts.push({ text: link, link });
    at = start + link.length;
  }
  if (at < text.length) parts.push({ text: text.slice(at) });
  return parts;
}

/** The links in a message, in order. */
export function messageLinks(text: string): string[] {
  return messageParts(text).flatMap((p) => (p.link ? [p.link] : []));
}

/** The in-app path a ThirdPlace link opens, or null for any other link. */
export function inAppPath(link: string): string | null {
  const m = /^(?:https?:\/\/)?(?:www\.)?thirdplace\.app(\/[^\s?#]*)?/i.exec(
    link,
  );
  if (!m) return null;
  return m[1] && m[1] !== "/" ? m[1] : "/";
}

/** Opens a link: a ThirdPlace page in the app, anything else in the browser. */
export function openMessageLink(link: string): void {
  const path = inAppPath(link);
  if (path) {
    router.push(path as Href);
    return;
  }
  const url = /^https?:\/\//i.test(link) ? link : `https://${link}`;
  void Linking.openURL(url).catch(() => undefined);
}

/** A message's text with its links underlined and tappable. */
export function MessageText({
  text,
  ...props
}: Omit<TextProps, "children"> & { text: string }) {
  const parts = messageParts(text);
  if (!parts.some((p) => p.link)) return <Text {...props}>{text}</Text>;
  return (
    <Text {...props}>
      {parts.map((p, i) =>
        p.link ? (
          <Text
            key={i}
            {...props}
            accessibilityRole="link"
            className={`underline ${props.className ?? ""}`}
            onPress={() => openMessageLink(p.link!)}
          >
            {p.text}
          </Text>
        ) : (
          p.text
        ),
      )}
    </Text>
  );
}
