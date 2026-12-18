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
import { profileVitals } from "@/lib/profileVitals";
import { ME } from "@/lib/stories";
import { gutterPx } from "@/theme";
import { InterestPicker } from "@/components/pickers/InterestPicker";
import { useConfirmLeave } from "@/lib/useConfirmLeave";
import { DiscardChangesSheet } from "@/components/DiscardChangesSheet";

export default function EditProfileScreen() {
  const me = useMyProfile();
  const [name, setName] = useState(me.name);
  const [bio, setBio] = useState(me.bio);
  const [lang, setLang] = useState(me.languages);
  const [interests, setInterests] = useState<readonly string[]>(me.interests);
  const [avatar, setAvatar] = useState(me.avatar);
  const [cover, setCover] = useState(me.cover);
  const [coverOpen, setCoverOpen] = useState(false);
  // Kjønn, Nasjonalitet and the age switch as onboarding set them (v69).
  const [gender, setGender] = useState(me.gender);
  const [nats, setNats] = useState(me.nationalities.join(MULTI_SEP));
  const [showAge, setShowAge] = useState(me.showAge);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [interestsOpen, setInterestsOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const nationalities = nats
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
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
  };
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
              languages: lang.trim(),
              interests,
              avatar,
              cover,
              gender,
              nationalities,
              showAge,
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
            pressedScale={0.97}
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
      <Input label="Navn" value={name} onChangeText={setName} maxLength={60} />
      <Input label="Bio" value={bio} onChangeText={setBio} multiline />

      <View className="gap-2">
        <Text variant="label" weight="semibold">
          Interesser
        </Text>
        {/* Drag to reorder (P9): hold a chip and drag; a tap removes it. */}
        <SortableChips
          items={interests.map((i, index) => ({
            key: i,
            node: (
              <Chip
                label={i}
                selected
                onPress={() => toggleInterest(i)}
                accessibilityHint="Trykk for å fjerne, hold og dra for å flytte"
                accessibilityActions={moveActions(index, interests.length)}
                onAccessibilityAction={onMoveAction(index, moveInterest)}
              />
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

      <Input label="Språk" value={lang} onChangeText={setLang} />

      <View className="gap-2">
        <Text variant="label" weight="semibold">
          Kjønn
        </Text>
        {/* As Preferanser's rows: a second tap clears the answer. */}
        <ChipGroup
          label="Kjønn"
          options={GENDER_OPTIONS}
          value={gender}
          onChange={(g) => setGender((cur) => (cur === g ? null : g))}
        />
      </View>

      <Input label="Nasjonalitet" value={nats} onChangeText={setNats} />

      {/* Whether the age shows with the name (founder 2026-12-07). The whole
          row toggles, as Innstillinger' switch rows do; the Switch stays the
          one accessible control. */}
      <Pressable
        accessible={false}
        onPress={() => setShowAge((v) => !v)}
        contentClassName="flex-row items-center gap-3 py-2"
        pressedScale={0.99}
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
        <View className="gap-2">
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
          {avatar ? (
            <Button
              label="Fjern bildet"
              variant="secondary"
              onPress={() => {
                setAvatar(null);
                setPhotoOpen(false);
              }}
            />
          ) : null}
          <Button
            label="Avbryt"
            variant="ghost"
            onPress={() => setPhotoOpen(false)}
          />
        </View>
      </Sheet>

      <Sheet
        visible={coverOpen}
        onClose={() => setCoverOpen(false)}
        title="Bakgrunnsbilde"
      >
        <View className="gap-2">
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
          {cover ? (
            <Button
              label="Fjern bildet"
              variant="secondary"
              onPress={() => {
                setCover(null);
                setCoverOpen(false);
              }}
            />
          ) : null}
          <Button
            label="Avbryt"
            variant="ghost"
            onPress={() => setCoverOpen(false)}
          />
        </View>
      </Sheet>

      <Sheet
        visible={interestsOpen}
        onClose={() => setInterestsOpen(false)}
        title="Interesser"
      >
        <InterestPicker value={interests} onToggle={toggleInterest} />
        <Button
          label="Ferdig"
          variant="ink"
          onPress={() => setInterestsOpen(false)}
        />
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
            avatar={photoSource(avatar)}
            cover={photoSource(cover)}
            meta={publicMeta()}
            vitals={profileVitals({ gender, nationalities })}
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
