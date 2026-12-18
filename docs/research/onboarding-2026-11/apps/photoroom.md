# Photoroom (mobile) onboarding research

Researched 2026-11-29 for the ThirdPlace design comparison. Research only.

Screens: `../screens/photoroom/A-pre-app/` (18 files: 13 from Mobbin, numbered `01`-`13`, plus 5 from a second recording, prefixed `alt-`) and `../screens/photoroom/B-in-app/` (7 files). Source table: `photoroom.sources.md`.

**Source caveats.**

- Main A flow = Mobbin, "Photoroom iOS", flow "Onboarding", 13 screens, iOS 393x852, version label "Latest", **no recording date shown**. Free tier, so only this flow was open. Android was not offered. The images are **browser zoom captures of Mobbin's flow viewer** (about 289x610 px, flow order), not Mobbin's original files: Mobbin's image URLs are signed and the tool blocked reading them, so curl was not possible.
- Second recording = screensdesign.com showcase (iOS video, 7 stills, **no date shown**; a full video is partly locked). It shows a **different order**: sign-in comes before the first result. The two recordings disagree on this; I did not resolve which is newer (see "Conflict" below).
- Photoroom's own help article "Create a new Photoroom account" (page date 2026-01-12) describes the iOS startup order in text and is the closest to a first-party source.
- B is thin. The app itself was not run. B = a short list of in-app screens from the screensdesign recording, four Photoroom help-center images (page dated 2026-08-19; these are partial-screen crops), and one day-1 e-mail from a third-party e-mail gallery.
- Not available: push-notification copy, notification permission prompt, photo-permission prompt screens (none seen in either recording).

## WHAT (A, pre-app)

### Flow 1: Mobbin (iOS, 13 screens, files `01`-`13`)

| #   | Screen                     | Copy and controls seen                                                                                                                                                                                                                                                                                                                                                                                                                           |
| --- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 01  | Splash                     | Dark navy, gradient "P/R" logo, home indicator.                                                                                                                                                                                                                                                                                                                                                                                                  |
| 02  | Welcome                    | Collage of sneaker product photos ("DROP READY"), "Photoroom" wordmark, laurel badge "300M Downloads", "Create pro-level images with the best AI editing tools in the market", white "Continue", legal line (Terms, Privacy policy). No sign-in option on the screen.                                                                                                                                                                            |
| 03  | Question 1                 | Thin progress bar (about 1/6). "How did you hear about Photoroom?" List: Word of mouth, Social media, Someone shared a link with me, Google search, App Store, ChatGPT (or AI tools), Shopify. Single choice; no Continue button visible (selected row highlighted blue).                                                                                                                                                                        |
| 04  | Question 2                 | Progress about 2/6. "Do you sell physical products online?" Yes, it's my main job / Yes, occasionally as a side hustle / No, I don't sell any products online. Single choice.                                                                                                                                                                                                                                                                    |
| 05  | Question 3, empty          | Progress about 4/6. "What will you be using Photoroom for?" "Choose the options that best suit your goals." Multi-select with checkboxes: Advertising content, Print assets (flyers, posters, cards), Personal photos, Background removal / changes, Product images for my shop, Logo design, Social media content, Something else. "Continue" disabled (pale purple).                                                                           |
| 06  | Question 3, selected       | Three ticked (Personal photos, Background removal / changes, Logo design); "Continue" turns solid purple.                                                                                                                                                                                                                                                                                                                                        |
| 07  | Start from a photo         | Progress about 5/6. "Start from a photo. Magically remove the background from one of your pictures." Collage (man on beach, dog, teddy bear). Primary "Select a photo", secondary "Use a sample image".                                                                                                                                                                                                                                          |
| 08  | Sample picker              | Bottom sheet "Choose one of these images" with X: six samples (gold earrings, blue car, dress, toy dragon, burger, portrait). Blue car highlighted.                                                                                                                                                                                                                                                                                              |
| 09  | Processing                 | Car photo on white with a thin purple scan line at the top edge. No text.                                                                                                                                                                                                                                                                                                                                                                        |
| 10  | Result                     | Progress nearly full. "Just like magic / Background removed!" Car cut out on white. Primary "Start creating".                                                                                                                                                                                                                                                                                                                                    |
| 11  | Paywall                    | Purple header "Photoroom. Sharp. Seamless. Built to help you sell." Pro / Max toggle. "Start your 7-day free Pro trial". "AI tools for e-commerce brands that are ready to sell." Five ticks: advanced AI tools (Product Staging, Virtual Model...), 500 Batch exports per month, edit up to 250 images at once on mobile, AI image credit allowance, high-resolution exports. "Continue". No price visible in this crop and no close X visible. |
| 12  | Home, opened on the result | Back arrow (top left), "Get Pro" pill. Filter chips: All, Listing, Social, Editing. "Recommended edits" 3x2 grid built from the user's car: Backgrounds, Studio Shot, Original image, Ghost mannequin, Resize, Model. "Edit with AI" prompt box ("Get studio look"). "Classics" row. Bottom tab bar: Home, AI tools, Batch, Content, Products.                                                                                                   |
| 13  | Home, normal               | Bell, "Pro" pill, search "Search templates, tools, designs", chips, "Keep creating" row (the car as Backgrounds / Studio Shot, a dress as Model), a big promo card "Virtual Model: Now available in Advanced quality for more realistic results" with "Try it" and "Start from a photo". Same 5 tabs.                                                                                                                                            |

Counts for Flow 1 (read from the screens):

- **Screens from launch to the main app:** 13 (11 before the main home; 12 is the home arrived at via the result).
- **Taps, minimum path:** about 9: Continue (02), one tap per single-choice question if they auto-advance (03, 04; unverified whether a Continue exists), tick at least one + Continue (05-06: 2 taps), Use a sample image, pick a sample, Start creating, Continue on paywall. Ignoring the sample path, "Select a photo" replaces two taps by the iOS photo picker.
- **Questions asked:** 3 (acquisition source; sells physical products yes/no; use goals, multi-select). All appear skippable only by choosing "Something else" / "No": no Skip link seen.
- **Account created:** **not in this recording**. Nothing between launch and the home asks for e-mail, name or login.
- **Permissions:** none seen. The sample-image path avoids the photo-library prompt; "Select a photo" (07) would open it (inference, the picker itself is not shown).
- **Paywall position:** screen 11 of 13, **after** the first result (10) and **before** the home. Trial offer, "Continue" as the only visible control.

### Flow 2: screensdesign recording (iOS, files `alt-01`-`alt-05`)

| #      | Screen       | Copy and controls seen                                                                                                                                                                                                                                                                                                                                                                                              |
| ------ | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| alt-01 | Welcome      | Photo of a ceramic bowl on a shelf with a thumbnail strip of styled variants along the bottom. "Welcome to Photoroom / Create professional images". White "Continue", legal line.                                                                                                                                                                                                                                   |
| alt-02 | Question     | Progress about 1/3. "What can Photoroom help you with?" Single list with checkboxes: Posting on social media (Instagram, TikTok, YouTube...), Creating promotional materials (Ads, flyers, other marketing assets), Expressing creativity (Sharing creations with community, family, and friends), Selling something (E-commerce store, marketplaces, social media...), Something else (Really curious!). Continue. |
| alt-03 | Sign-in      | "Sign in to Photoroom. It will make your experience smoother and allow you to play with more functionalities." Continue with Apple / Facebook / Google, "Other Options", legal line, X.                                                                                                                                                                                                                             |
| alt-04 | First result | Blue progress strip at the top, sparkles around a cut-out portrait (background removed).                                                                                                                                                                                                                                                                                                                            |
| alt-05 | Paywall      | "Pro plan. Efficient. Accessible." Pro / Max toggle, "Get 1 week free!", feature list (batch mode, all AI tools, optimise and resize for platforms, 40 exports with AI features per week). Two plans: $5.99 / week and $89.99 / year (marked "7-days free trial", "$1.73/week, billed yearly"). Start Free Trial, "Renews automatically after trial. Cancel anytime." Close X.                                      |

screensdesign's text (fact, from the page): mandatory sign-up at 00:40, two system permission prompts right away with no warm-up, one-tap background removal at 01:30, paywall at 01:33. In this order the account is created **before** the first result; the page does not say which permissions.

### Conflict between the sources

- Mobbin (13 screens): 3 questions, sample image, **no account**, paywall after result.
- screensdesign: 1 question, **sign-in before the first result**, paywall after result.
- Photoroom help article (2026-01-12), iOS: startup may include cookie settings, a "how you heard about us" question, entering your name, the introduction, a subscription choice and exporting a photo; log in "from the Content screen"; "To export the result, you sign in to Photoroom"; "skip buying a subscription by selecting Continue until the payment schedule screen, then selecting X". Android: the same without the name. This matches Mobbin (deferred account) and not the screensdesign order.
- Best reading (inference): the screensdesign recording is an older or a differently-tested variant; Photoroom A/B tests onboarding (see Sources) so both may coexist. Dates for both recordings are unknown.

## WHAT (B, in-app first session)

Files in `B-in-app/`: `01`-`02` screensdesign (AI logo generator and its result), `03`-`06` Photoroom help-center images, `07` day-1 e-mail.

- **Home as a workbench, filled by the first photo (Mobbin 12, 13).** The user's first cut-out immediately populates "Recommended edits" and "Keep creating" with variants of that very image (Backgrounds, Studio Shot, Model...). So the first home is not empty; it is built from the sample the user just chose. (fact from screens)
- **First core action.** Help article (updated 2026-08-19): from Home tap "Start from a photo", the background is removed automatically ("Skip background removal" is an option), then pick a tool or template (Recommended edits, category filters), edit, Save. Mobbin 13 shows the same "Start from a photo" button on a promo card.
- **Export is the first completion.** "Ready to share" sheet (`06-help-ready-to-share-ios.jpg`, light and dark): Save to camera roll, Share image, Send link, Settings, then a "Keep creating" strip (Backgrounds, Video, Studio shot, Model) and "Close design". Help says the account login is needed to export.
- **Logo generation in the recording (screensdesign, B 01-02).** A "Logo" sheet with four generated logo options and a prompt field ("Screensdesign", Size Portrait (3:4), Style Modern): an AI tool used as a first-session showcase. This is not labelled onboarding on the page; it shows what the user could try next.
- **Hints / tooltips / checklist / empty states:** none observed in either recording. No progress checklist. The only progress device is the onboarding bar in A (1/6 to full in Flow 1).
- **Upsells in-product.** Contextual paywall after tapping "Unlock Super Batch" at 10:05 (fact, screensdesign page: shows the Max paywall). "Get Pro" pill in the header (Mobbin 12) and a "Pro" pill with a check on the normal home (13).
- **Notification prompt:** none seen. **unverified**.
- **Day 0-1 e-mails (Sequenzy gallery, single account, Oct 2026).** Day 0 (2026-10-04): "Photoroom code" login code e-mail (sent with sign-up/sign-in; consistent with the help article's "magic code"). Day 1 (2026-10-05): "Get 20% when friends subscribe" (gallery listing title "Get paid every time a friend subscribes"): referral pitch, "you earn 20% for every friend who subscribes", the friend must subscribe "via web (not the mobile app)", button "Join the referral program". Gallery says no dedicated welcome e-mail was captured. One account, so this is one sample, not the full sequence.
- **Day 2-3 pushes / e-mails:** not documented anywhere I could read. **unverified**.

## WHY

- **Value before account (Flow 1).** **fact** Photoroom's own help text says the account is needed "to export the result", i.e. after the intro cut-out. Adapty's 2023 review calls a short demo before the paywall, letting users try object extraction, "a definite plus" because it helps users familiarize themselves with the capabilities. **inference** The first magic moment (cut-out) is shown without any account, and the account is deferred to the moment of highest intent (export).
- **Sample image removes the permission and the effort.** **inference** "Use a sample image" gives a result with zero photo-library permission and no need to find a good photo; six samples map to what users sell or post (jewellery, car, dress, burger, portrait, toy). No source states Photoroom's reason.
- **Use-case questions feed the Home.** **inference** Question 2 ("Do you sell physical products online?") and 3 (goals) use e-commerce words and the paywall copy says "AI tools for e-commerce brands that are ready to sell" and the sample set is product heavy; Home chips (Listing, Social) and "Recommended edits" match. No source states that answers change the screens; it was not tested.
- **Paywall right after the wow.** **fact** screensdesign: paywall appears three seconds of video time after the first background removal (01:30 vs 01:33). Mobbin shows it as the screen right after "Background removed!". **inference** Placement is at the peak of perceived value; the soft paywall (X or repeated Continue) keeps the free path open (help article).
- **Experimentation culture.** **fact** Photoroom's data team states product decisions, "ML models, onboarding tweaks, pricing tests", are based on A/B tests and sequential testing (blog 2025-11-05). A second post (2026-01-04) lists paywall conversion, export rate, time to export and export retention as usual A/B metrics. **inference** Two different onboarding orders in the two recordings is consistent with live tests; export is treated as a success metric.
- **Referral in day 1.** **fact** the e-mail text above. **inference** Referral is pitched before the user has necessarily exported; payout only on web subscriptions, which pushes web purchase (no store fee).

## HOW

Numbers only where a source states them.

- 7-day free trial on the yearly plan, $89.99 / year, "$1.73/week", weekly $5.99: screensdesign still alt-05 (recording date not shown). Adapty paywall library (entry dated 2024-09-23, snippet via search): Remove Background Pro weekly $4.99, monthly $9.99, annual $89.99. Prices vary by region and test.
- Paywall copy in Flow 1: 500 batch exports per month; edit up to 250 images at once on mobile (screen 11).
- screensdesign alt-05 variant: 40 exports with AI features per week.
- Social proof on welcome: "300M Downloads" (screen 02, as shown; no source for the figure beyond the screen).
- Timing: first background removal at 01:30 and paywall at 01:33 of the screensdesign video; sign-up at 00:40; "Unlock Super Batch" at 10:05.
- Onboarding step count: screensdesign says 11 steps (page claim).
- Help article: Email sign-ups receive a "magic code".
- Referral: 20% of the friend's subscription value, web subscriptions only (e-mail text).
- Conversion rates, drop-off, trial-to-paid, notification opt-in: **unverified** (no Photoroom source).
- Sacra (2024-03-15) says generative AI features were gated behind a paid plan of about $13/month; no onboarding data.

## Technique tags

- magic moment before sign-up (Flow 1, fact from help text + Mobbin)
- deferred account (login at export; help article)
- sample content / "Use a sample image"
- paywall after value (result, then paywall)
- soft paywall with X (help article)
- use-case question (multi-select goals) and "do you sell products" qualifier
- acquisition-source question ("How did you hear")
- progress bar across questions and first result
- personalised first home built from the user's first image
- recommended-edits grid as next-step menu
- contextual paywall on a locked feature (Super Batch)
- referral e-mail on day 1
- A/B-tested onboarding (inference from 2025 blog; variant order differs between recordings)
- sign-in before value (alt variant, for contrast)

## Sources

1. Mobbin, Photoroom iOS Onboarding flow (13 screens), viewed 2026-11-29, publish/recording date not shown. https://mobbin.com/flows/80139c78-5c46-460c-96e2-8f0d9f576f57
2. screensdesign.com, Photoroom: AI Photo Editor showcase (video stills + timeline), date not shown. https://screensdesign.com/showcase/photoroom-ai-photo-editor
3. Photoroom Help, "Create a new Photoroom account", page date 2026-01-12. https://help.photoroom.com/en/articles/5296952-create-a-new-photoroom-account
4. Photoroom Help, "Create your first Photoroom design", page date 2026-08-19. https://help.photoroom.com/en/articles/7917215-create-your-first-photoroom-design
5. Adapty, Paywall Newsletter #12 (Photoroom paywall review), 2023-08-01. https://adapty.io/blog/markdown/paywall-newsletter-12.md6. Photoroom Inside, "Why sequential testing is the right way to experiment at the speed of PLG apps like Photoroom", 2025-11-05. https://www.photoroom.com/inside-photoroom/sequential-testing-ab-test-photoroom
6. Photoroom Inside, "Our Setup for A/B Testing LLMs with Millions of Users", 2026-01-04. https://www.photoroom.com/uk/inside-photoroom/our-setup-for-a-b-testing-llms-with-millions-of-users
7. Sequenzy e-mail gallery, Photoroom (day 0 and day 1 e-mails), Oct 4-5, 2026. https://www.sequenzy.com/email-examples/brands/photoroom
8. Sacra, Photoroom revenue research, 2024-03-15 (context only). https://sacra.com/research/photoroom-background-removal-app
9. Adapty paywall library, Photoroom entry dated 2024-09-23 (via search snippet, page not opened). https://adapty.io/mobile-paywall-library/photoroom-ai-photo-editor/
