// Rediger profil (PDF p13): photo with "Bytt bilde", Navn, Bio, Interesser
// with "+ Legg til", Språk, Lagre. A form page since Phase 12 H4c. Lagre
// writes the shared in-memory profile (src/lib/myProfile.ts), so Profil shows
// the change, then goes back and confirms. Phase 18 (screen benchmark,
// Hinge): "Forhåndsvis" shows the unsaved draft the way others see a person
// page, and leaving with unsaved changes asks "Forkaste endringene?" first.
// BLOCKED_CONTRACT_GAP: no profile backend and no media upload, so "Bytt
// bilde" can only add the bundled portrait or remove the photo (same as
// onboarding's "Legg til profilbilde").
import { type Href } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";

import { showToast, showToastAfterSheet } from "@/components/Toast";
import {
  Avatar,
  Chip,
  ChipGroup,
  FormPage,
  Icon,
  IconButton,
  Pressable,
  SortableChips,
  Text,
  moveActions,
  onMoveAction,
  Button,
  Input,
  Sheet,
  SheetActions,
  Switch,
} from "@/components/ui";
import { moveItem } from "@/lib/reorder";
import { confirmToast } from "@/copy";
import { myHostedPublic } from "@/features/people/myHosted";
import {
  AVATAR_OVERLAP,
  PersonProfileBody,
} from "@/features/people/PersonProfileBody";
import { pickGalleryPhoto, pickProfilePhoto } from "@/lib/photoPicker";
import { ProfileCover } from "@/features/people/ProfileCover";
import { MULTI_SEP } from "@/lib/preferences";
import {
  GENDER_OPTIONS,
  photoSource,
  profileDraftChanged,
  publicMeta,
  publicName,
  updateMyProfile,
  useMyProfile,
} from "@/lib/myProfile";
import { goBackOr } from "@/lib/navigation";
import { HighlightsRow } from "@/components/stories/StoryRows";
import { flagOf, profileVitals } from "@/lib/profileVitals";
import {
  cleanHandle,
  SOCIAL_NETWORKS,
  type SocialLinks,
} from "@/lib/socialLinks";
import { PROFILE_LANGUAGES } from "@/lib/profileLanguages";
import { COUNTRIES } from "@/features/onboarding/data/countries";
import { BIO_MAX, NAME_MAX } from "@/features/onboarding/data/limits";
import {
  ChecklistPicker,
  PickerField,
} from "@/components/pickers/ChecklistPicker";
import { useProfileCounts } from "@/lib/following";
import { ProfileCounts } from "@/features/people/ProfileCounts";
import { ME } from "@/lib/stories";
import { gutterPx } from "@/theme";
import { InterestPicker } from "@/components/pickers/InterestPicker";
import { useConfirmLeave } from "@/lib/useConfirmLeave";
import { DiscardChangesSheet } from "@/components/DiscardChangesSheet";

// A picked interest: 40 tall like a chip, 48 to touch.
const CHIP_BOX = { minHeight: 40 } as const;
const CHIP_SLOP = { top: 4, bottom: 4 } as const;

export default function EditProfileScreen() {
  const me = useMyProfile();
  const [name, setName] = useState(me.name);
  const [bio, setBio] = useState(me.bio);
  // Språk and Nasjonalitet as lists picked from (0870), saved as before.
  const [langs, setLangs] = useState<readonly string[]>(() =>
    splitList(me.languages),
  );
  const [langOpen, setLangOpen] = useState(false);
  const [interests, setInterests] = useState<readonly string[]>(me.interests);
  const [avatar, setAvatar] = useState(me.avatar);
  const [cover, setCover] = useState(me.cover);
  const [coverOpen, setCoverOpen] = useState(false);
  // Kjønn, Nasjonalitet and the age switch as onboarding set them (v69).
  const [gender, setGender] = useState(me.gender);
  const [nationalities, setNationalities] = useState<readonly string[]>(
    me.nationalities,
  );
  const [natOpen, setNatOpen] = useState(false);
  const [showAge, setShowAge] = useState(me.showAge);
  const [socials, setSocials] = useState<SocialLinks>(me.socials);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [interestsOpen, setInterestsOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const lang = langs.join(MULTI_SEP);
  const draft = {
    name,
    bio,
    languages: lang,
    interests,
    avatar,
    cover,
    gender,
    nationalities,
    showAge,
    socials,
  };
  const counts = useProfileCounts();
  const leave = useConfirmLeave(profileDraftChanged(me, draft));

  const toggleInterest = (i: string) =>
    setInterests((s) => (s.includes(i) ? s.filter((x) => x !== i) : [...s, i]));
  const moveInterest = (from: number, to: number) =>
    setInterests((s) => moveItem(s, from, to));

  return (
    <FormPage
      title="Rediger profil"
      trailing={
        <IconButton
          icon="eye-outline"
          label="Forhåndsvis"
          onPress={() => setPreviewOpen(true)}
        />
      }
      footer={
        <Button
          label="Lagre"
          variant="ink"
          disabled={name.trim().length === 0}
          onPress={() => {
            leave.allowLeave();
            updateMyProfile({
              name: name.trim(),
              bio: bio.trim(),
              languages: lang,
              interests,
              avatar,
              cover,
              gender,
              nationalities,
              showAge,
              socials: cleanSocials(socials),
            });
            goBackOr("/profile" as Href);
            showToast(confirmToast.profileSaved);
          }}
        />
      }
    >
      {/* The cover and the photo edited where they show (user 2026-12-18,
          0862: as X's and Instagram's Rediger profil): the cover across the
          top with a camera over it, the photo half on it with a badge. */}
      <View style={{ marginHorizontal: -gutterPx, marginTop: -16 }}>
        <ProfileCover source={photoSource(cover)}>
          <IconButton
            icon="camera-outline"
            label={cover ? "Bytt bakgrunnsbilde" : "Legg til bakgrunnsbilde"}
            variant={cover ? "media" : "floating"}
            onPress={() => setCoverOpen(true)}
          />
        </ProfileCover>
        <View
          className="items-start px-gutter"
          style={{ marginTop: -AVATAR_OVERLAP }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={avatar ? "Bytt bilde" : "Legg til bilde"}
            onPress={() => setPhotoOpen(true)}
          >
            <View className="rounded-full border-4 border-background bg-background">
              <Avatar
                name={name || me.name}
                source={photoSource(avatar)}
                size="xl"
                decorative
              />
            </View>
            <View className="absolute bottom-1 right-1 h-8 w-8 items-center justify-center rounded-full border-2 border-background bg-ink">
              <Icon name="camera-outline" size="sm" tone="onInk" />
            </View>
          </Pressable>
        </View>
      </View>
      <Input
        label="Navn"
        value={name}
        onChangeText={setName}
        maxLength={NAME_MAX}
        // A name: the keyboard offers it and capitalises each word
        // (controls review 2026-12-24, item 117).
        autoComplete="name"
        autoCapitalize="words"
      />
      <View className="gap-1">
        <Input
          label="Bio"
          value={bio}
          onChangeText={(t) => setBio(t.slice(0, BIO_MAX))}
          maxLength={BIO_MAX}
          multiline
        />
        {/* The same cap and count as the onboarding's Om deg (0870). */}
        <Text variant="caption" tone="muted" className="self-end">
          {`${bio.length}/${BIO_MAX}`}
        </Text>
      </View>

      <View className="gap-2">
        <Text variant="label">Interesser</Text>
        {/* Drag to reorder (P9): hold a chip and drag; a tap removes it,
            which its ✕ now shows (controls review 2026-12-24, item 89). */}
        <SortableChips
          items={interests.map((i, index) => ({
            key: i,
            node: (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={i}
                accessibilityHint="Trykk for å fjerne, hold og dra for å flytte"
                accessibilityActions={moveActions(index, interests.length)}
                onAccessibilityAction={onMoveAction(index, moveInterest)}
                onPress={() => toggleInterest(i)}
                press="small"
                hitSlop={CHIP_SLOP}
                contentClassName="flex-row items-center gap-2 rounded-full bg-ink pl-4 pr-3"
                contentStyle={CHIP_BOX}
              >
                <Text variant="label" tone="onInk">
                  {i}
                </Text>
                <Icon name="close" size="sm" tone="onInk" />
              </Pressable>
            ),
          }))}
          trailing={
            <Chip
              label="+ Legg til"
              variant="outline"
              onPress={() => setInterestsOpen(true)}
            />
          }
          onReorder={moveInterest}
        />
      </View>

      <PickerField
        label="Språk"
        value={lang}
        placeholder="Velg språk"
        onPress={() => setLangOpen(true)}
      />

      <View className="gap-2">
        <Text variant="label">Kjønn</Text>
        {/* As Preferanser's rows: a second tap clears the answer. */}
        <ChipGroup
          label="Kjønn"
          options={GENDER_OPTIONS}
          value={gender}
          onChange={(g) => setGender((cur) => (cur === g ? null : g))}
        />
      </View>

      <PickerField
        label="Nasjonalitet"
        value={
          nationalities.length > 0
            ? nationalities
                .map((n) => `${flagOf(n) ?? ""} ${n}`.trim())
                .join(MULTI_SEP)
            : ""
        }
        placeholder="Velg land"
        onPress={() => setNatOpen(true)}
      />

      {/* Usernames on other networks (0870): a text field per network with
          its logo, typed as a username (no capitals or autocorrect); a
          pasted profile link is cut to the username when saved. */}
      <View className="gap-3">
        <Text variant="title" accessibilityRole="header">
          Sosiale medier
        </Text>
        {SOCIAL_NETWORKS.map((n) => (
          <View key={n.key} className="flex-row items-end gap-3">
            <View className="h-14 w-11 items-center justify-center">
              <Icon name={n.icon} size="md" tone="muted" />
            </View>
            <View className="flex-1">
              <Input
                label={n.label}
                type="handle"
                placeholder="brukernavn"
                value={socials[n.key] ?? ""}
                onChangeText={(t) => setSocials((s) => ({ ...s, [n.key]: t }))}
                maxLength={100}
              />
            </View>
          </View>
        ))}
      </View>

      {/* Whether the age shows with the name (founder 2026-12-07). The whole
          row toggles, as Innstillinger' switch rows do; the Switch stays the
          one accessible control. */}
      <Pressable
        accessible={false}
        onPress={() => setShowAge((v) => !v)}
        contentClassName="flex-row items-center gap-3 py-2"
        press="card"
      >
        <Text variant="body" className="flex-1">
          Vis alderen din
        </Text>
        <Switch
          value={showAge}
          onValueChange={setShowAge}
          label="Vis alderen din" // [F]
        />
      </Pressable>

      <Sheet
        visible={photoOpen}
        onClose={() => setPhotoOpen(false)}
        title="Profilbilde"
      >
        {/* Pick first, Avbryt next, Fjern last (sheets review 2026-12-24). */}
        <SheetActions>
          {/* The phone's own photo picker (0639; it used to set a bundled
              portrait the person never chose). */}
          <Button
            label={avatar ? "Velg et annet bilde" : "Velg bilde"}
            variant="ink"
            onPress={() => {
              setPhotoOpen(false);
              void pickProfilePhoto().then((r) => {
                if (r.status === "picked") setAvatar({ uri: r.uri });
                else if (r.status === "unavailable")
                  showToastAfterSheet(confirmToast.photoUnavailable);
              });
            }}
          />
          <Button
            label="Avbryt"
            variant="secondary"
            onPress={() => setPhotoOpen(false)}
          />
          {avatar ? (
            <Button
              label="Fjern bildet"
              variant="danger"
              onPress={() => {
                setAvatar(null);
                setPhotoOpen(false);
              }}
            />
          ) : null}
        </SheetActions>
      </Sheet>

      <Sheet
        visible={coverOpen}
        onClose={() => setCoverOpen(false)}
        title="Bakgrunnsbilde"
      >
        <SheetActions>
          {/* The phone's own photo picker, as the profile photo (0639). */}
          <Button
            label={cover ? "Velg et annet bilde" : "Velg bilde"}
            variant="ink"
            onPress={() => {
              setCoverOpen(false);
              void pickGalleryPhoto().then((r) => {
                if (r.status === "picked") setCover({ uri: r.uri });
                else if (r.status === "unavailable")
                  showToastAfterSheet(confirmToast.photoUnavailable);
              });
            }}
          />
          <Button
            label="Avbryt"
            variant="secondary"
            onPress={() => setCoverOpen(false)}
          />
          {cover ? (
            <Button
              label="Fjern bildet"
              variant="danger"
              onPress={() => {
                setCover(null);
                setCoverOpen(false);
              }}
            />
          ) : null}
        </SheetActions>
      </Sheet>

      <Sheet
        visible={langOpen}
        onClose={() => setLangOpen(false)}
        title="Språk"
        fullHeight
      >
        {/* The tall sheet keeps the gutter itself (item 120: it was
            doubled). */}
        <View className="flex-1 gap-3">
          <ChecklistPicker
            label="Språk"
            options={PROFILE_LANGUAGES}
            value={langs}
            onToggle={(l) => setLangs((s) => toggleIn(s, l))}
            placeholder="Søk etter språk"
          />
          <View className="border-t border-line bg-background pt-3">
            <Button
              label={langs.length > 0 ? `Ferdig (${langs.length})` : "Ferdig"}
              variant="ink"
              onPress={() => setLangOpen(false)}
            />
          </View>
        </View>
      </Sheet>

      <Sheet
        visible={natOpen}
        onClose={() => setNatOpen(false)}
        title="Nasjonalitet"
        fullHeight
      >
        <View className="flex-1 gap-3">
          <ChecklistPicker
            label="Nasjonalitet"
            options={COUNTRIES}
            value={nationalities}
            onToggle={(n) => setNationalities((s) => toggleIn(s, n))}
            placeholder="Søk etter land"
            leading={(n) => (
              <Text variant="title" importantForAccessibility="no">
                {flagOf(n) ?? ""}
              </Text>
            )}
          />
          <View className="border-t border-line bg-background pt-3">
            <Button
              label={
                nationalities.length > 0
                  ? `Ferdig (${nationalities.length})`
                  : "Ferdig"
              }
              variant="ink"
              onPress={() => setNatOpen(false)}
            />
          </View>
        </View>
      </Sheet>

      <Sheet
        visible={interestsOpen}
        onClose={() => setInterestsOpen(false)}
        title="Interesser"
        // Tall, with the search on top and «Ferdig (n)» at the foot while
        // the 84 interests scroll between (item 90).
        fullHeight
      >
        <View className="flex-1 gap-3">
          <InterestPicker fill value={interests} onToggle={toggleInterest} />
          <View className="border-t border-line bg-background pt-3">
            <Button
              label={
                interests.length > 0 ? `Ferdig (${interests.length})` : "Ferdig"
              }
              variant="ink"
              onPress={() => setInterestsOpen(false)}
            />
          </View>
        </View>
      </Sheet>

      {/* The draft as others will see it (Hinge's "View"): the same body as
          a person page, without Følg / Melding, nothing saved. */}
      <Sheet
        visible={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Forhåndsvisning"
        fullHeight
      >
        <ScrollView
          className="flex-1"
          // Edge to edge like the page itself (the sheet keeps a gutter):
          // the cover spans the sheet and the body keeps its own gutter.
          style={{ marginHorizontal: -gutterPx }}
          contentContainerClassName="gap-4 pb-12 pt-2"
          showsVerticalScrollIndicator={false}
        >
          <Text variant="caption" tone="muted" className="px-gutter">
            Slik ser andre profilen din.
          </Text>
          <PersonProfileBody
            name={publicName({
              name: name.trim() || me.name,
              age: me.age,
              showAge,
            })}
            photoName={name.trim() || me.name}
            avatar={photoSource(avatar)}
            cover={photoSource(cover)}
            meta={publicMeta()}
            vitals={profileVitals({ gender, nationalities })}
            socials={cleanSocials(socials)}
            counts={<ProfileCounts {...counts} who="Du" />}
            highlights={<HighlightsRow ownerId={ME} preview />}
            bio={bio.trim()}
            interests={interests}
            hosted={myHostedPublic()}
          />
        </ScrollView>
      </Sheet>

      <DiscardChangesSheet
        visible={leave.asking}
        onStay={leave.stay}
        onDiscard={leave.leave}
      />
    </FormPage>
  );
}

/** A saved list («Norsk, Engelsk») as its items. */
function splitList(v: string): string[] {
  return v
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
}

/** Adds an item, or takes it out when it is there. */
function toggleIn(list: readonly string[], item: string): string[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

/** The usernames as saved: cleaned, empty ones left out. */
function cleanSocials(links: SocialLinks): SocialLinks {
  const out: SocialLinks = {};
  for (const n of SOCIAL_NETWORKS) {
    const h = cleanHandle(links[n.key] ?? "");
    if (h) out[n.key] = h;
  }
  return out;
}
