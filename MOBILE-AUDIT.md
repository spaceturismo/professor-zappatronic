# Mobile Audit

Completed November 27, 2026 using Chrome with Playwright touch emulation.

## Scope And Results

177 checks: 59 surfaces at 360x844 and 390x844 portrait, plus 844x390 landscape. All 42 games, six apps, seven homepage views, readable catalog, Deck Studio builder and duel, and Keypad loaded with HTTP 200. No checked initial or exercised subsequent screen produced document-width overflow, uncaught JavaScript errors, or failed script requests. Screenshots were captured for each check; representative homepage, gameplay and editor screens were visually inspected.

The other three minigames share the checked homepage Minigames view. The automated run exercises its first available launch, not every minigame round or secret branch. Separate prior checks covered browser profile creation, switching, rating isolation, deletion, malformed data and blocked storage.

This is a layout and startup audit, not a blanket mobile acceptance certificate. A successful tap means a launch/menu action was exercised and its resulting screen inspected; it does not prove movement, combat or a full campaign works without a keyboard. Ten games received initial-layout coverage only. Small controls inside imported games/apps remain possible; the run is not a comprehensive accessibility or minimum-touch-target certification. Physical iOS/Android testing, slow-network behavior, sustained WebGL performance, audio, every export path and full gameplay remain unverified. TikTok requests and the homepage intro were bypassed for deterministic catalog checks; third-party media availability is not covered.

## Game Coverage

### Subsequent Touch Follow-Up

The table below records the original November 27 audit, not current catalog labels. A subsequent focused check covered Heartbox and Photon at 360x844, 390x844 and 844x390, including touch launch, held joystick input, camera gestures and action taps. Heartbox dialogue interception and overlapping HUD/potion controls were repaired; Photon received a compact touch-action grid and separated tutorial/status layout. All six combinations passed runtime-error, viewport-width and HUD/control-bounds assertions, with screenshots inspected. Both catalog entries now carry Mobile-friendly labels qualified to Heartbox's opening gameplay and Photon's training controls. Full campaigns, other modes and physical-device performance are not certified. Run `node scripts/check-phone-games.cjs` against the local preview to repeat these checks.

Every row passed the three viewport layout/startup checks. Support labels come from confirmed controls, not the mere presence of pointer handlers.

| Game | Catalog Support | Additional Tap Check |
| --- | --- | --- |
| Pixel Omniverse | Not verified | Guest, dimension hub, brawler Play |
| Freddles After Dark | Mobile-friendly | Launch |
| Heartbox Dodge 3D Expanded | Not verified | Launch |
| Arena Clash | Desktop only | Launch |
| Orb Runner | Mobile-friendly | Launch |
| Hyper Twilight Chapter 1 | Not verified | Launch |
| Rift Racer 3D | Mobile-friendly | Skip intro, Quick Race |
| Silent Vault 3D Heist | Desktop only | Continue |
| Wizard Academy 3D | Desktop only | Enter valley |
| The Land Has No Edge | Not verified | Play |
| Dusk Dojo - Pixel Fighter | Mobile-friendly | 1 Player |
| Steel and Sinew | Not verified | Launch |
| The Marrow House | Not verified | Launch |
| Vacancy - Case File 2 | Desktop only | Canvas menu and intro to play |
| Hollow Pines - The Hall | Not verified | Launch |
| Hollow Pines - Night Watch | Not verified | Begin night |
| Last Frame - Night Shift | Desktop only | Canvas menu and intro to play |
| Photon Arena | Not verified | Launch |
| Worldsmith Globe | Not verified | Landing-site flow |
| The Beyond Files 4 - The Workshop | Desktop only | Initial layout only |
| The Beyond Files 3 - Blackout Ward | Not verified | Initial layout only |
| The Beyond Files 2 - Randy | Not verified | Initial layout only |
| The Beyond Files 1 - The Girl in the 4th Dimension | Mobile-friendly | Initial layout only |
| Ankle Breakers | Not verified | Launch |
| Wren, Folded | Not verified | Launch |
| Walker | Not verified | Start walking |
| Wick and Cinder 3 | Not verified | Initial layout only |
| Wick and Cinder Saga | Not verified | Launch |
| Juke Hour | Not verified | Initial layout only |
| Vengeful Pendulum | Desktop only | Canvas tap |
| WorldWalker | Not verified | Start walking |
| Worldsmith | Not verified | Found realm |
| Trickshot Tapes | Not verified | Canvas tap |
| Wick and Cinder III | Not verified | Launch |
| Wick and Cinder 2 | Mobile-friendly | Initial layout only |
| Wick and Cinder | Mobile-friendly | Initial layout only |
| Total Mayhem | Not verified | Solo campaign launch |
| Hollowmere | Not verified | Initial layout only |
| Nimbo's Rainbow Garden | Mobile-friendly | Launch |
| Wumble and Tink | Mobile-friendly | Launch |
| Fractured Depths | Mobile-friendly | Hero creation launch |
| Skybound Drift | Mobile-friendly | Explore launch |

Fractured Depths also received a separate touch hero-creation check. Skybound Drift's touch controls render in both orientations; landscape provides more gameplay space. Desktop-only games can fit a phone screen without being phone-playable. Uncertain games remain Not verified rather than being incorrectly promoted or rejected.

## Apps And Site

All six app entries passed all three sizes: Math Meadow, Claude Demo Mode, Business Plan Maker, Beat Painter, Pitch Slots and Deck Studio. Beat Painter received a Play tap; separate prior checks verified touch note toggling in its internally scrolling grid. Pitch Slots received a welcome-dismissal tap. Deck Studio's launcher, custom-card editor and duel board were checked separately, including deck selection and the coin-flip transition. Other app entries received initial-layout coverage, not exhaustive feature testing.

Homepage coverage includes Games, Apps, Music, Minigames, Latest drops, About and Contact, plus the readable catalog. Intentional internal scrolling, including Beat Painter's note grid and deck card rows, is not classified as page overflow.

## Corrections

- Replaced broken external game catalog links with the same-site game mirrors.
- Fixed Wizard Academy's duplicate JavaScript declaration that prevented startup.
- Enlarged homepage touch controls and Beat Painter's mobile note cells to 44px.
- Made Beat Painter's wide note grid scroll internally instead of squeezing its cells.
- Classified Vacancy and Last Frame as Desktop only based on keyboard/mouse gameplay.
- Added Fractured Depths and Skybound Drift to the confirmed Mobile-friendly list.
- Corrected audit routing for Pixel Omniverse's asynchronous guest/hub flow, Rift Racer's intro, and canvas-based menu targets; these were test-harness issues, not game fixes.

## Reproduce

Install Playwright outside the published site or point `PLAYWRIGHT_MODULE` at an existing installation; Chrome must be installed. The script starts and closes its own local HTTP server. No production server is required.

```powershell
$env:PLAYWRIGHT_MODULE = 'C:/path/to/node_modules/playwright'
$env:MOBILE_AUDIT_WIDTHS = '360,390,844'
node scripts/audit-mobile.cjs
```

Default output is `%TEMP%/zappatronic-mobile-audit`, containing `results.json` and screenshots. `MOBILE_AUDIT_SLUGS` filters specific catalog slugs, `MOBILE_AUDIT_OUTPUT` selects another output folder, and `MOBILE_AUDIT_WORKERS` defaults to one to avoid false WebGL startup timeouts. Inspect `checkError`, `errors`, `failed`, HTTP status and each captured screen's `overflow`; the script records failures without automatically making the process exit nonzero. Source-regex `inputEvidence` is diagnostic only and must not be used as proof of mobile playability.