# Spotify onboarding research (for ThirdPlace comparison)

Research date: 2026-11-29. Screens: `../screens/spotify/`. Source table: `spotify.sources.md`.
Legend: **[fact]** = published or visible in a captured screen; **[inference]** = my reading, no source.

Mobbin access note: the logged-in Mobbin account is on the free tier (a "PRO - Upgrade for full access" banner shows). The newest "Onboarding" flow (16 screens, iOS, uploaded Jan 12, 2026, flow tags "Creating Account" + "Onboarding") was viewable and is captured. The rest of Mobbin's Spotify screens (588 screens, 187 flows) was not mined: the screens grid is mostly unlabeled and lazy-loaded, and many tiles are locked. I did not work around any lock.

## WHAT (A, pre-app)

Mobbin flow "Onboarding in Spotify", iOS 393x852, uploaded Jan 12, 2026 (16 screens, in order):

| #     | Screen          | Content                                                                                                                                                                                                                                                                                                                             |
| ----- | --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | Splash          | Green logo on black                                                                                                                                                                                                                                                                                                                 |
| 2     | Welcome         | Logo, "Millions of songs. Free on Spotify.", primary "Sign up for free", secondary "Log in"                                                                                                                                                                                                                                         |
| 3     | Sign-up options | "Sign up to start listening": Continue with email, Continue with Google, Continue with Apple; "Already have an account? Log in"                                                                                                                                                                                                     |
| 4-6   | Email           | "Create account" header, "What's your email?", hint "You'll need to confirm this email later.", disabled Next, then enabled, then spinner (check)                                                                                                                                                                                   |
| 7-8   | Password        | "Create a password", hint "Use at least 10 characters.", Next                                                                                                                                                                                                                                                                       |
| 9-10  | Date of birth   | "What's your date of birth?" date wheel, Done, Next                                                                                                                                                                                                                                                                                 |
| 11-12 | Name + terms    | "What's your name?" ("This appears on your Spotify profile."), copy "Spotify is a personalised service.", Terms of Use + Privacy Policy statement ("By tapping Create account, you agree..."), one optional checkbox "Share my registration data with Spotify's content providers for marketing purposes.", button "Create account" |
| 13    | Loading         | Three-dot loader (account created)                                                                                                                                                                                                                                                                                                  |
| 14    | Push primer     | "Turn on push notifications." / "Get updates about new music, special offers, events and more." Buttons "Turn on notifications" / "Not now". Footer: "Manage your notification categories in Settings at any time."                                                                                                                 |
| 15-16 | Artist picker   | "Choose 3 or more artists you like." Search field, 3-column grid of round artist avatars (first row Taylor Swift, Drake, Morgan Wallen), skeleton state then loaded photos                                                                                                                                                          |

Earlier recording (ScreensDesign, undated, older build, public free images `sd-01..08`): welcome button reads "Sign up free"; there is an extra **gender** step ("What's your gender?" Female / Male / Other / Non-binary / Prefer not to say) between DOB and name; after the push primer the listing shows podcast picking, a playlist recommendation, and an App Tracking Transparency warm-up plus system prompt (those later screens are blurred/locked on ScreensDesign, so only their titles are known). [fact: listing titles; screens not viewable]

Key counts and timings:

- Welcome to account created: 3 taps for the method choice and entry (Sign up for free, Continue with email, then 5 typed/pick steps: email, password, DOB, name+consent, Create account). About 8 taps/screens before the account exists. [fact, from captured flow]
- Sign-up happens BEFORE personalisation, and before any content is shown. No value preview or content browsing before the account (only the tagline "Millions of songs. Free on Spotify."). [fact]
- Permissions: push notification primer comes right after account creation, before the artist picker, with a soft "Not now". No location, contacts or photo permission in the flow. ATT (tracking) appears in the older recording only. [fact]
- Taste question: one, artist picker (minimum 3, "3 or more"). Older recording also had podcasts. A 2018 newsroom post said "five or more artists" - the minimum has been lowered since. [fact]
- Paywall: none inside the onboarding flow. Free tier is the default ("Free on Spotify"); Premium is offered later in-app (see B). [fact]
- First meaningful action: after the artist picker the user lands in the main app (the Home) with picks applied; first play = about 1 tap from Home. The post-picker landing screen was not in the captured flow (the flow ends at the picker). [fact: flow ends; inference: lands on Home]
- No progress bar or step counter anywhere in the flow. [fact, screens; also noted by a PM teardown on Medium, see sources]

## WHAT (B, in-app)

Limited evidence; the Mobbin free tier and ScreensDesign blur hid most post-onboarding screens. Verified items only:

- Premium offer screen inside the app ("Available plans", "US$0 for 4 months", "Individual", "Cancel anytime", button "Try 4 months for US$0" that opens the website; offer ends Dec 31, 2025). Seen in Mobbin's Spotify screens grid (`B-in-app/01`). It is an in-app upsell, not an onboarding step. [fact]
- Personalised playlists: Spotify's newsroom (Aug 27, 2018) says picking artists at sign-up feeds "15 personalized and curated playlists" (Discover Weekly, RapCaviar, Broken Heart, up to six Daily Mixes) with Discover Weekly updating Mondays and Release Radar Fridays once there is enough listening data. [fact]
- Notification control: support page lists "Email and push notifications" (news, offers, concert recommendations, artist updates), non-optional "Emails about account activity", and "Sponsored recommendations" with a "Learn more" opt-out. Nothing about friend/social notifications. [fact]

Public screens added (Spotify newsroom promo art, not a recorded first run; `screens/spotify/B-in-app/02-08`):

- Home (04, Dec 2025 art): top row has the profile avatar + filter chips All / Music / Podcasts / Audiobooks, a 2-column grid of quick-play tiles that includes a Blend tile ("Alex + Sam"), Discover Weekly, DJ, Release Radar and "daylist", then a "Jump back in" shelf. Bottom tabs: Home, Search, Your Library, Create.
- Profile drawer and Listening stats (04): drawer rows "What's new", "Listening stats", "Recents", "Your Updates", "Settings and privacy". The stats screen shows the week's top artist and top song with a share icon. Callouts: "Tap your profile icon", "Go to Listening stats", "Discover your weekly top artists and tracks". [fact: promo art, not onboarding]
- Your Library (02, Sep 5, 2025): chips Playlists / Songs / Podcasts / Audiobooks plus a filter icon opening "Filter by" with Activities (Chill, Party, Yoga...), Moods, Genres, each with counts; a chosen filter becomes a green chip. A power feature that only makes sense once the library has content. [fact]
- Discover Weekly (03, Dec 2025): copy "Your shortcut to hidden gems, deep cuts, and future faves, updated every Monday. You'll know when you hear it." with genre chips (Hyperpop, Funk, Electronica, R&B) as listening controls. [fact]
- Messages (07-08, Aug 26, 2025; group sharing added Jan 28, 2026): Now Playing, share icon, "Share with" sheet, compose, then "Message request sent: You'll be able to share and chat more with each other after Olivia accepts your message request." The share sheet lists "Suggested" people with reason lines "You've been in the same Jam recently", "You follow each other", "You have collaborative playlists together", plus an "Invite friends to Messages" block ("Send a friend a link to share and chat with you in Messages. (They'll get the content you wanted to share, too!)", button "Invite"). [fact]
- None of these screens is a coach mark or empty state. A new-user empty Your Library, the Blend invite screen, the Jam start screen and Taste profile were not found as public images (support.spotify.com Blend article has icons only). First-run hints and tooltips remain **unverified**.
- Coach marks, tooltips, empty-state copy, checklists, guided first task, day 1-3 mechanics: **unverified** for Spotify today. I found no published Spotify schedule of day 1-3 pushes/emails. A community thread (2018) reports an onboarding email sequence (offline listening, suggestions, device connections, Discover Weekly) several days apart; single anecdote, treat as unverified.

## WHY

- Account first, personalise second. Spotify asks sign-up data and the artist picker only after the user decided to join; the tagline carries the value pitch. [fact: sequence; inference: free tier makes the commitment small enough]
- Artist picker exists to solve cold start. Spotify Research (Sep 18, 2025): "we leverage onboarding signals, such as selected artists, genres, or languages" and route them through the same embedding pipeline as established users, shifting to behaviour as activity grows. [fact]
- Soft push primer before the OS prompt: the app explains the value ("new music, special offers, events") and gives "Not now" so a refusal does not burn the one-shot OS prompt. [inference; standard pattern, no Spotify statement]
- Lowering the picker minimum (5 in 2018 to 3 now) and keeping search + skeleton states reduces effort. [inference]
- Marketing-data consent is a separate optional checkbox, not bundled with terms. [fact: screen; reason: inference, legal/GDPR]

## HOW

- Techniques (all [fact] from captured screens unless noted): social/Apple/Google/email options; email-first form split into single-question screens with disabled-until-valid Next; inline hint under the field; DOB wheel; consent text on the last form screen; push primer with benefit line and "Not now"; round-avatar multi-select with search and a minimum count; skeleton loading for the image grid.
- Published results with numbers (Spotify Research, 2025-09-18, about its user-representation model, not about UI conversion): "Cold-start (within 4 hours of joining): +5% accuracy gain"; "Without onboarding signals: nDCG@50 on onboarding-aligned clusters drops by 13.8%". [fact]
- Third-party figure from a different app (Anghami engineering talk, found via search snippet, not verified by me): 17% more users chose artists when shown a variety of artists without genres. Treat as unverified, not Spotify data.
- No published Spotify numbers for onboarding completion, drop-off, or retention found: **unverified**.
- Home feed shaped by answers: yes per the 2018 newsroom post and the 2025 research post. [fact]

## Social / network notes

- No social step in the onboarding flow: no friends, contacts sync, follow suggestions or invite. [fact, from the 16 screens] The first social interaction is deferred and user-initiated.
- Blend: found by searching "Blend" in the Search tab, then "Invite"; the shared playlist is created only after the friend accepts; each participant gets a share card after a group Blend; available to Free and Premium (newsroom, Mar 30, 2022; group up to 10). A later update (secondary press) moved entry to the "+" Create button. Friends Mix appears after three two-person Blends (newsroom coverage; secondary). [fact]
- Jam: invite by phone tap (Bluetooth), QR code or link; only Premium can start one, any user can join (TechCrunch, Sep 26, 2023; up to 32 people). [fact]
- Messages (newsroom, Aug 26, 2025): the social graph is bootstrapped from shared activity, not contact sync: suggestions come from "same Jam recently", "follow each other", "collaborative playlists together". A first message is a "message request" the other person must accept. Group sharing for up to 10 people was added Jan 28, 2026 (newsroom update note). [fact]
- Blend steps (support.spotify.com, undated): mobile Your Library, "+", Blend, Invite, send link; up to 10 friends; the result lives under Made for You. [fact]
- For ThirdPlace: Spotify gets a solo value loop (taste picker to personal playlists) first and bolts social on as optional shared artefacts with a share card; invitations are the vehicle. [inference]

## Sources

Dated sources (full table with images in `spotify.sources.md`):

- Mobbin Spotify iOS Onboarding flow, uploaded Jan 12, 2026: https://mobbin.com/flows/9000ce52-fb97-4c05-b5b3-c34cde455142
- Spotify Research, Sep 18, 2025: https://research.atspotify.com/2025/9/generalized-user-representations-for-large-scale-recommendations
- Spotify newsroom, Listen your way (Smart Filters), Sep 5, 2025: https://newsroom.spotify.com/2025-09-05/new-user-controls-personalize-listening/
- Spotify newsroom, 25 ways Spotify leveled up in 2025, Dec 29, 2025: https://newsroom.spotify.com/2025-12-29/year-in-features
- Spotify newsroom, Introducing Messages, Aug 26, 2025 (update Jan 28, 2026): https://newsroom.spotify.com/?p=35774
- Spotify newsroom, Blend update, Mar 30, 2022: https://newsroom.spotify.com/2022-03-30/discover-and-listen-to-music-with-even-more-friends-and-family-plus-some-of-your-favorite-artists-with-spotifys-newest-blend-update/
- Spotify newsroom, taste onboarding, Aug 27, 2018 (origin of the technique): https://newsroom.spotify.com/tag/taste-onboarding/

See `spotify.sources.md` (Mobbin flow Jan 12, 2026; Spotify Research Sep 18, 2025; Spotify newsroom Mar 30, 2022 and Aug 27, 2018; TechCrunch Sep 26, 2023; Spotify support notification page (undated); ScreensDesign (undated); Medium PM teardown (seen only through search summary, date unverified)).

## Technique tags

taste-picker, answers-shape-feed, push-primer, soft-ask-not-now, account-before-personalisation, single-question-screens, social-login-options, skeleton-loading, minimum-selection, optional-marketing-consent, no-progress-bar, social-deferred, invite-to-share-card, free-tier-no-paywall-in-onboarding
