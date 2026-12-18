# Blinkist: screenshot sources

All paths are relative to `docs/research/onboarding-2026-11/`. A files come from Mobbin (logged-in Chrome, free tier; "Blinkist iOS", flow "Onboarding", 17 screens, 393x852, version label "Latest"; viewed 2026-11-29). Mobbin's "More info" shows an upload date of May 18, 2026 for the last screen (flow page itself shows no recording date; the trial timeline in the paywall reads "Mar 31 / Apr 2", so it was recorded around a March start). Mobbin signed image URLs cannot be read out of the page, so each screen was saved as a zoomed browser screenshot (242x524 px, low resolution). One duplicate screen (a second "10%" progress frame) was left out.

Mobbin flow URL: https://mobbin.com/flows/a9e95e3d-961b-422b-b217-d3fe6fe34e0f

| File                                                        | Source URL                                                    | Source name                               | Recording/publish date                               |
| ----------------------------------------------------------- | ------------------------------------------------------------- | ----------------------------------------- | ---------------------------------------------------- |
| screens/blinkist/A-pre-app/01-splash.png                    | https://mobbin.com/flows/a9e95e3d-961b-422b-b217-d3fe6fe34e0f | Mobbin, Blinkist iOS Onboarding, screen 1 | flow date not shown; last screen uploaded 2026-05-18 |
| screens/blinkist/A-pre-app/02-welcome-get-started.png       | same                                                          | Mobbin, screen 2                          | same                                                 |
| screens/blinkist/A-pre-app/03-value-slide-running.png       | same                                                          | Mobbin, screen 3                          | same                                                 |
| screens/blinkist/A-pre-app/04-value-slide-waiting.png       | same                                                          | Mobbin, screen 4                          | same                                                 |
| screens/blinkist/A-pre-app/05-goals-question.png            | same                                                          | Mobbin, screen 5                          | same                                                 |
| screens/blinkist/A-pre-app/06-goals-selected.png            | same                                                          | Mobbin, screen 6                          | same                                                 |
| screens/blinkist/A-pre-app/07-social-proof.png              | same                                                          | Mobbin, screen 7                          | same                                                 |
| screens/blinkist/A-pre-app/08-categories-picker.png         | same                                                          | Mobbin, screen 8                          | same                                                 |
| screens/blinkist/A-pre-app/09-rate-title-1.png              | same                                                          | Mobbin, screen 9                          | same                                                 |
| screens/blinkist/A-pre-app/10-rate-title-2.png              | same                                                          | Mobbin, screen 10                         | same                                                 |
| screens/blinkist/A-pre-app/11-preparing-10pct.png           | same                                                          | Mobbin, screen 11                         | same                                                 |
| screens/blinkist/A-pre-app/12-preparing-100pct.png          | same                                                          | Mobbin, screen 12                         | same                                                 |
| screens/blinkist/A-pre-app/13-trial-timeline-paywall.png    | same                                                          | Mobbin, screen 13                         | same                                                 |
| screens/blinkist/A-pre-app/14-save-purchase-signup.png      | same                                                          | Mobbin, screen 14                         | same                                                 |
| screens/blinkist/A-pre-app/15-signup-email-filled.png       | same                                                          | Mobbin, screen 15                         | same                                                 |
| screens/blinkist/A-pre-app/16-trial-started-push-primer.png | same                                                          | Mobbin, screen 16                         | same                                                 |
| screens/blinkist/A-pre-app/17-home-first.png                | same                                                          | Mobbin, screen 17                         | same                                                 |

B files are the public App Store listing marketing screenshots (Blinkist: Book Summaries Daily, listing version 11.37.3 released 2026-11-05 per the iTunes lookup API). They are store marketing images (illustrative, not a recorded first session), downloaded from Apple's public image CDN via the iTunes lookup API (https://itunes.apple.com/lookup?id=568839295&country=us), resized by the CDN to 600x1300.

| File                                                            | Source URL                                               | Source name                  | Recording/publish date                                   |
| --------------------------------------------------------------- | -------------------------------------------------------- | ---------------------------- | -------------------------------------------------------- |
| screens/blinkist/B-in-app/01-home-blink-of-the-day.png          | https://apps.apple.com/us/app/id568839295 (screenshot 2) | App Store listing screenshot | listing current 2026-11-29 (version 11.37.3, 2026-11-05) |
| screens/blinkist/B-in-app/02-explore-categories.png             | same (screenshot 8)                                      | App Store listing screenshot | same                                                     |
| screens/blinkist/B-in-app/03-weekly-goal-statistics.png         | same (screenshot 6)                                      | App Store listing screenshot | same                                                     |
| screens/blinkist/B-in-app/04-challenge-every-day-collection.png | same (screenshot 3)                                      | App Store listing screenshot | same                                                     |
| screens/blinkist/B-in-app/05-guided-collection-7-days.png       | same (screenshot 4)                                      | App Store listing screenshot | same                                                     |
| screens/blinkist/B-in-app/06-title-page-play-audio-text.png     | same (screenshot 7)                                      | App Store listing screenshot | same                                                     |

## Skipped sources

- Mobbin Blinkist screens other than the Onboarding flow (Home, library, summary, settings): Pro-locked on the free tier; not attempted. Only 1 flow listed for the app.
- Mobbin signed image URLs: reading them out of the page was blocked by the browser tool, so zoom screenshots were used instead (low resolution).
- Blinkist's original write-up of the trial timeline (uxplanet.org, "How solving our biggest customer complaint at Blinkist led to a 23% increase in conversion"): Cloudflare "Just a moment" challenge / HTTP 403. Not bypassed. Its content is taken from secondary sources that cite it (see blinkist.md).
- Indie Hackers post on trial reminders: HTTP 403 for the fetch tool; only the search-result snippet was used.
- Botsi: not searched (search for Blinkist teardowns found nothing on botsi.com; time spent on paywall sources that did answer).
- Google Play listing screenshots: not fetched (App Store set was enough and public).
- YouTube: not used.
- Return emails and pushes (day 1 to 3): no public screenshot found; Reteno's gallery entry for Blinkist could not be read as text and its message-sequence block appears to belong to another app.
