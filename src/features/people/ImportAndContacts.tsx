import { router, type Href } from "expo-router";
import { useState } from "react";
import { Share, View } from "react-native";

import {
  Button,
  Card,
  EmptyState,
  FormPage,
  Header,
  Icon,
  Input,
  Screen,
  Text,
} from "@/components/ui";
import { INVITE_MESSAGE } from "@/features/people/inviteLink";
import {
  canPaste,
  normalizeLink,
  pasteText,
} from "@/features/people/pasteLink";

// Importer innhold (PDF p26): paste a link (event page, Instagram post) to
// start an experience. Importer opens Legg til's experience draft with the
// link in Beskrivelse; the rest is filled in there (Add review 2026-12-15:
// it toasted «Importert» with nothing filled in). BLOCKED_CONTRACT_GAP: no
// content-import contract; the link is not opened or parsed.
export function ImportContentScreen() {
  const [url, setUrl] = useState("");
  // Checked when the field is left or Importer is pressed, not from the
  // first letter (controls review 2026-12-24, item 75).
  const [checked, setChecked] = useState(false);
  const link = normalizeLink(url);
  const showError = checked && url.trim().length > 0 && link === null;
  const submit = () => {
    setChecked(true);
    if (!link) return;
    setUrl(link);
    // Back to the Legg til it was opened from (0582): the form leaves the
    // stack, so back from there does not reopen it (0454), and no second
    // Legg til lands on top of the first.
    router.dismissTo({
      pathname: "/add",
      params: { link, at: String(Date.now()) },
    } as Href);
  };
  const paste = canPaste()
    ? () => {
        void pasteText().then((t) => {
          if (!t.trim()) return;
          setUrl(normalizeLink(t) ?? t.trim());
          setChecked(true);
        });
      }
    : null;
  return (
    <FormPage
      title="Importer innhold"
      footer={
        <Button
          label="Importer"
          variant="ink"
          softDisabled={link === null}
          onPress={submit}
        />
      }
    >
      <Text variant="body" tone="muted">
        Lim inn en lenke til et arrangement eller et innlegg. Lenken blir med i
        beskrivelsen, og du fyller ut resten i neste steg.
      </Text>
      <Input
        label="Lenke"
        placeholder="https://…"
        value={url}
        onChangeText={(t) => {
          setUrl(t);
          // A fixed link clears the error at once; a new one waits.
          if (checked && normalizeLink(t)) setChecked(false);
        }}
        onBlur={() => {
          if (!url.trim()) return;
          setChecked(true);
          // A bare address gets its https:// (eventbrite.no/…).
          if (link && link !== url) setUrl(link);
        }}
        onSubmitEditing={submit}
        returnKeyType="go"
        type="url"
        error={
          showError ? "Skriv inn en hel lenke, f.eks. https://…" : undefined
        }
        trailing={
          paste ? (
            <Button
              label="Lim inn"
              variant="ghost"
              size="sm"
              fullWidth={false}
              onPress={paste}
            />
          ) : undefined
        }
        trailingWidth={paste ? 96 : undefined}
      />
      <Card muted padding="compact" className="gap-2">
        {[
          "Arrangementssider",
          "Instagram-innlegg",
          "Facebook-arrangementer",
        ].map((s) => (
          <View key={s} className="flex-row items-center gap-2">
            <Icon name="link-outline" size="sm" tone="ink" />
            <Text variant="label" weight="regular">
              {s}
            </Text>
          </View>
        ))}
      </Card>
    </FormPage>
  );
}

// Inviter kontakter (PDF p22). HIG review ACCOUNT-24 (0847): its button read
// like the phone's «Allow», asked nothing and then toasted «Kontaktene er
// hentet». Contacts cannot be read or matched yet, so the page offers what
// works: the invitation link through the phone's share sheet, where the
// person picks who gets it. Nothing is claimed afterwards (Android's share
// sheet does not say whether it was sent). BLOCKED_CONTRACT_GAP: the device
// contacts permission is never requested and no contact is read or uploaded.
export function InviteContactsScreen() {
  return (
    // One title, in the bar; the state fills the rest and sits centred
    // (design audit 2026-12-25: a second title under the bar title, and
    // the state stuck to the top of a scroll body).
    <Screen edges={["top", "bottom"]}>
      <Header title="Inviter kontakter" />
      <EmptyState
        icon="people-outline"
        title="Send lenken din til kontaktene dine"
        message="Du velger selv hvem som får den."
        // The page's own action, an 8 px button like every other (design
        // audit 2026-12-25): the state's single-action slot draws the
        // PDF p26 empty-state pill, which is for a way out of an empty
        // list, not a page's purpose.
        footer={
          <View className="w-full max-w-xs">
            <Button
              label="Del invitasjonslenken"
              variant="ink"
              onPress={() => void Share.share({ message: INVITE_MESSAGE })}
            />
          </View>
        }
      />
    </Screen>
  );
}
