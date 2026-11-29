# ThirdPlace onboarding walk (PARTIAL, interrupted 2026-11-29)

Status: the walk was stopped because another actor drives the same emulator. Only the guest path was captured.

## Interference (blocker)

- Foreign adb activity on emulator-5554 during this walk: force-stop + relaunch of com.thirdplace.app (log: "Killing ... stop com.thirdplace.app due to from pid ..." at 16:18, 16:24, 16:32, 16:40, 16:41 device time), taps at (541,2106) ("Fortsett som gjest" centre) at 16:22, 16:31, 16:36, 16:40, 16:41, and Metro on :8092 went down and came back around 16:30 (restarted with --clear).
- Result: the sign-up walk (A2), login walk (A3) and tab walks (B) were not started because the app was reset or sent to the map by the other actor mid-flow.

## A1 Guest path (captured)

| #   | screen                                                                                                                                   | route                  | taps                   | what user learns                                                                                     | friction                                                                                | screenshot                 |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- | ---------------------- | ---------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | -------------------------- |
| 1   | Splash (pink, mark + "ThirdPlace")                                                                                                       | app/index.tsx          | 0                      | -                                                                                                    | Single frame, hands over to Welcome on first frame; could not be captured               | none                       |
| 2   | Welcome: "Velkommen hjem" / "Finn ditt neste stamsted i nabolaget." Buttons: Kom i gang, Fortsett som gjest, "Allerede medlem? Logg inn" | app/(auth)/welcome.tsx | 1 (Fortsett som gjest) | One-line pitch only                                                                                  | F-A1: the pitch says nothing about what the app does beyond "stamsted"; no value slides | A-pre-app/02-welcome.png   |
| 3   | Map (Kart), straight in, no OS permission dialog, no welcome/coach mark                                                                  | app/(tabs)/map.tsx     | -                      | Search bar, mode pills (For deg, Trending, Live, Utforsk, Lagret), Oslo "428 treff" sheet, five tabs | F-A2: mode pills unexplained; F-A3: nothing welcomes a new user                         | A-pre-app/10-guest-map.png |

Totals guest path: 2 product screens (splash, Welcome) before the map, 1 tap. After `pm clear` the dev client first shows a developer-menu intro (2 dev-only taps: Continue, close).
No OS permission dialog (location or notifications) appeared on launch.
Mapbox tile errors (ERR_QUIC_PROTOCOL_ERROR) show as a red dev toast on the emulator.

## Code notes (from app/onboarding.tsx, not walked)

8 steps: role, "Dette er deg" (birthday 18+ gate), social style, intents, interests (min 5), preferences, permissions ("Gi tillatelser"), feed preview ("Utforsk byen din"). Steps 2, 3, 5 are optional ("Hopp over" until something is picked). Business/Enterprise roles branch to /business-onboarding. Then register, then code, then map.

## Not done

A2 sign-up, A3 login, all of B, wall-clock seconds.
