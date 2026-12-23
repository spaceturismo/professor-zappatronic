# Homepage Updates

## Page Library And Media Improvements

Added profile-scoped favorites and recently opened player visits, shareable catalog filters, validated profile export/import into a new profile, clipboard bug reports with selectable-text fallback, and explicitly scoped controller input badges/filtering. TikTok embeds now load only after selection, retaining direct links without JavaScript. Source backups remain independent from browser profile exports. The self-hosted browser workflow test covers these additions at phone and desktop widths with deterministic media playback. The owner approved publication on December 22, 2026.

## Diagnostics And Backup Tools

Added local source analysis, checksum-verified source snapshots, safe restore into new directories, browser error catchers and configurable interaction/reload stress tests. Test-only frame probes record rejected promises, failed resources, CSP and WebGL events, DOM counts, heap readings and long tasks. Five diagnostic fixtures passed; source analysis reported no issues. The expanded integrated soak stalled and a retry encountered a closed browser, so extended stress stability remains unverified. These tools add no visitor telemetry or gameplay instrumentation. The owner approved publication on December 20, 2026. See TESTING.md for commands, storage guidance and limitations.

## Controller And Review Fixes

Controller navigation now activates checkboxes and radio buttons, edits dropdown selections, and respects actual focus. The player preserves the selected input mode while its frame loads. Photon keeps its native controller menus and gameplay without duplicate adapter activation. Browser checks cover form controls, Heartbox menu launch, mapped input, disconnect release and responsive toolbar layout. Tests now use a locked repository-local Playwright dependency; the mobile audit returns a failure status when checks fail. Physical controllers, console browsers and full campaigns remain unverified. The owner approved publication of all pending changes on December 18, 2026.

## Text-Only Review Follow-Up

Moved the closed Browser Profiles dialog below main content, leaving its header opener and behavior unchanged. Generated game and app fallback listings now include actual screenshots, and the homepage's no-JavaScript Apps section contains all six app entries rather than only a catalog link. Added YouTube, TikTok and contact-form footer links. Verified Watch the channel reveals and scrolls to Channels. Existing interactive thumbnails, filters, six app cards, Music-only TikTok view and the correctly placed Quick challenges label were retained. Keypad has one clickable full-game link plus its embedded game, not two launch links.

Completed the additional phone checks at 360x844, 390x844 and 844x390. Heartbox's cutscene was above its touch layer; dialogue taps now reach it, with movement buttons hidden during dialogue. Its potion targets and status panels no longer cover touch actions. Photon's apparent hidden-control failure was a launch-timing/visibility-check issue, not missing touch support. Its touch actions now use a compact grid with separate tutorial and status space. Desktop layouts are unchanged.

Both games now have Mobile-friendly labels with explicit opening-gameplay/training-only qualifiers and landscape recommendations. `node scripts/check-phone-games.cjs` checks touch launch, Heartbox dialogue advancement, held movement input, camera gestures, action taps, runtime errors, page overflow and visible HUD/control bounds across all six game/viewport combinations. Screenshots were visually inspected. Full campaigns, other Photon modes and physical iOS/Android performance remain unverified. The owner approved publication on December 6, 2026.

## Creator Hub Checklist

Added the owner's About story: the lab began as a social-media homepage, then grew to include music and games. Confirmed all games are free and following/sharing is the support option. About & Channels is explicit in the menu. TikTok Beats now belongs only to Music, not Latest drops. Removed visitor-facing JSON links while retaining the data feed for the player and metadata. Readable listings now have one launch link: direct without JavaScript, enhanced to the fullscreen player with JavaScript.

Replaced the permanent Now loading label, added profile-storage context, described Circuit Pairs and Keypad, and clarified the shared Google contact form and data handling. Existing screenshots, search/filters, featured picks and real media embeds were retained. Pixel Omniverse's brawler received a full touch-driven match launch, post-countdown movement hold/release and attack checks at 390x844 and 844x390. Its Mobile-friendly label includes a brawler-only verification qualifier; other modes and physical-device performance remain unverified. See [CLAUDE-CHECKLIST.md](CLAUDE-CHECKLIST.md). The owner approved publication after reviewing the changes and supplying the final About wording.

## Distinct Game Titles

Renamed six catalog titles to distinguish their mechanics: Wick and Cinder 3 becomes Wick and Cinder: Sparkflight 3D; Wick and Cinder III becomes Wick and Cinder: Twinflame Tactics; Worldsmith becomes Worldsmith: Kingdoms; Worldsmith Globe becomes Worldsmith: Planetfall Survival; WorldWalker becomes WorldWalker: Planet Explorer; Walker becomes Walker: Open Roads. Old titles remain searchable. Catalog cards, bug-report choices, readable listings, metadata and player headings use the new titles. Slugs, game URLs, original in-game title screens, ratings and saved progress are unchanged.

## Fullscreen And Game Zoom

All 42 games and six apps now open through a same-origin player with browser fullscreen, 100-250% zoom, reset and a drag-to-pan mode for enlarged games. The four built-in minigames also have fullscreen and 100-200% zoom controls; Keypad's full-game link uses the shared player. Games retain their original files and same-origin browser saves. Direct links remain available in the readable catalog for browsers without JavaScript.

Fullscreen requires a user tap. Browsers that reject the Fullscreen API use an expanded viewport fallback, which cannot remove browser chrome. A compact toolbar remains outside the game surface so it does not cover the game's HUD. Game-provided fullscreen controls remain independent. Zoom magnifies the whole game interface, not an individual game's internal camera; pan mode temporarily captures gestures and can be toggled off to resume play.

Verified all 48 catalog entries plus Keypad load and zoom through the player. Tested fullscreen entry/exit, rejected-API fallback, zoom bounds, reset, drag panning, a zoomed game launch, nonblank canvas pixels and screenshots at phone/landscape/desktop sizes. Tested minigame fullscreen/zoom and preserved Circuit Pairs interaction. Wick and Cinder 2 can take a long time to initialize; fullscreen/zoom does not improve game performance or add touch gameplay to desktop-only titles.

## Completed Mobile Layout Audit

Completed 177 browser checks across 59 surfaces at 360x844, 390x844 and 844x390 with touch emulation: all 42 games, six apps, the Deck Studio builder and duel, Keypad, seven homepage views and the readable catalog. All checked pages returned HTTP 200 with no document-width overflow, uncaught JavaScript errors or failed script requests. Launch taps were exercised on 32 games; ten games received initial-layout coverage only. Full campaigns, every control, physical-device performance and third-party media are not certified.

Vacancy - Case File 2 and Last Frame - Night Shift are now correctly labeled Desktop only because their gameplay needs keyboard and mouse. A touchable menu does not make a game phone-playable. The full coverage matrix and remaining limitations are in [MOBILE-AUDIT.md](MOBILE-AUDIT.md).

## New Mobile Games

Added Fractured Depths and Skybound Drift from the two newest November 27 HTML downloads. Both are hosted under games/ and included in the Mobile-friendly filter, with actual screenshots. Verified loading at 360px and 390px without page overflow or runtime errors, plus touch hero creation and exploration launch. Skybound Drift recommends landscape orientation. Catalog totals: 42 games, six apps and four minigames.

The mobile audit also corrected catalog links to the existing same-site game mirrors, repaired Wizard Academy's duplicate JavaScript declaration, enlarged homepage touch controls, and made Beat Painter's note grid internally scrollable with 44px cells. This is layout and launch coverage, not full-game completion or physical-device performance certification.

## Browser Profiles And Tab Icon

Added browser-local website profiles with creation, switching, Guest mode and confirmed deletion. Each named profile has separate site ratings; existing ratings remain under Guest. Profiles persist on this browser only, have no passwords or cloud sync, and do not replace independent accounts or saves inside externally hosted games and apps. Blocked storage and invalid profile data leave Guest available without overwriting saved profiles. Replaced the game-screenshot favicon with a lightning-bolt SVG.

## Creative Apps

Maker Studio was removed from the catalog at the owner's request; its separate repository was not deleted. Beat Painter and Pitch Slots replace it, imported unchanged from Downloads/Beat Painter.html and Downloads/Pitch Slots (2).html into their own folders under apps/. Both have actual app screenshots and are excluded from game search and random selection. Totals: 40 games and 6 apps. Deck Studio remains one paired app.

## App Additions

Business Plan Maker and Maker Studio link to their existing public app repositories. Deck Studio is one Apps entry with a shared launcher, card builder and duel engine. Sources are Downloads/eckbuiler (10).html and Downloads/duel (24).html, both downloaded November 26, 2026. Imported unchanged as apps/deck-studio/eckbuiler.html and duel.html so their existing relative links and profile-scoped storage keep working on the same origin. Downloads are not modified. Existing saves on other origins do not automatically migrate to zappatronic.com.

Actual app screenshots accompany all three additions. Catalog totals: 40 games, 5 apps, 4 minigames. Beat Painter and Pitch Slots were also found among recent downloads but are not included in this change.

## Combined Catalog

Games & Apps is one scrollable view, with Apps directly below Games; `#apps` remains a direct link. Math Meadow is classified as an educational app alongside Claude Demo Mode. The catalog has 40 games and 2 apps. Worldsmith, Worldsmith Globe, WorldWalker and Trickshot Tapes retain game classification because they include conquest, survival or scoring mechanics. Browser rendering and generated HTML/JSON/schema share the explicit `appSlugs` list. Apps are excluded from game search and random selection.

TikTok beats are shared by Music and Latest drops without duplicating players.

## Visitor Improvements

Start here pins Pixel Omniverse, Freddles After Dark and Heartbox Dodge 3D Expanded ahead of personal rating sorting. The cache warning was removed. Existing screenshots and genre filters remain. Beyond Files, Hollow Pines and Wick and Cinder have expandable chapter groups; filters open matching chapters. Similar titles remain because their mechanics differ, with distinctions in their descriptions.

Music has its own view with three existing YouTube releases. Favicon and Open Graph share-image metadata reuse an existing game preview. Business inquiries use the existing feedback form, not a newly provisioned form service. Bug reports still use mailto and are not private server-side submissions.

Only Claude in Claude Demo Mode is listed. No embedded key was found in the integration-dependent original; it is omitted because it is not a standalone public chat app. Minigame challenge targets are editorial goals, not fabricated Professor records or prefilled personal bests. TikTok account renaming requires account access; the current working handle is preserved.

## Navigation and Sound

The Apps view contains Claude in Claude and its local demo, separated from the 41 games. Apps use Open app links and never appear in game search or genre filters. The readable HTML catalog has a dedicated HTML Apps heading. JSON catalog version 2 separates `games` and `apps` arrays.

With JavaScript enabled, the top navigation opens six views: Games, Apps, Minigames, Latest drops, About (bio and channels), and Contact (business and feedback). Games is the default. Hash links and browser history still work; the logo returns to the intro/home section. The empty Donate section was removed. Without JavaScript, the sections remain readable on one page.

Interface sound is opt-in, low-volume Web Audio synthesis for actions, the Reflex Zap ready cue, and minigame success cues. The checkbox remembers the preference locally and can mute the interface. Audio is initialized after interaction. Keypad and external media retain their independent audio controls.

## Readable HTML and Data

The homepage includes a complete no-JavaScript game listing. `catalog.html` is a standalone readable catalog; `catalog.json` provides games, minigames, metadata and update data for programs. Schema.org JSON-LD describes the catalog without inventing community ratings. Generate these files with `node scripts/build-readable.cjs`; the feed workflow also runs the generator. Gameplay, filters and ratings still require JavaScript. HTML and structured data make content accessible to parsers but do not guarantee inclusion in any AI service.

The catalog search, genre filter, random-game button, and email bug reports run in the browser. Reports are prepared in the visitor's email app; the site does not send or store them.

`scripts/refresh-feeds.ps1` writes recent game commits and the public YouTube upload feed to JSON. The scheduled GitHub Actions workflow refreshes them every four hours. Scheduled jobs can be delayed; this is not instant upload notification. It also supports Run workflow under Actions.

GitHub does not trigger a Pages build for commits made with the default Actions token. After a feed-only commit, trigger a Pages build explicitly with the Pages API (see the workflow).

YouTube channel: `UCGVwY61UH60w1vvO_ACSqdg` (`@Professor_Zappatronic`). If a feed request fails, retain the previously fetched videos.

The YouTube feed includes only videos published at or after `2026-11-02T02:45:16+00:00`, the publication time of Nevermore - Halloween Special. Older posts are removed from the homepage, not deleted from YouTube.

Latest drops combines game updates, site announcements, YouTube uploads, and TikTok beats. The curated TikTok entries are Microlarp (the user-supplied post `7711196441372347662`), Nuclear Biohazard, and Highway 3000 (a preview). Other posts are excluded. These entries are not automatically synchronized; use the linked TikTok post if a browser blocks the embedded player.

Four distinct minigames are available: Reflex Zap (reaction timing), Spark Catcher (timed target tapping), Circuit Pairs (memory matching), and Keypad (secret-code discovery and story puzzles). Keypad is imported from Downloads/Keypad.html with only mobile container-width corrections and embedded from minigames/keypad.html, with a full-game link. Circuit Pairs resets pending mismatch timers on restart. Target Rush was removed because its mechanics overlapped with Spark Catcher.

TikTok is linked as `@professorzappatronic`, using the profile URL supplied by the owner. Curated video IDs are preserved. Automatic individual TikTok posts require TikTok Display API approval and an OAuth connection with `video.list` permission, or a trusted third-party feed service. Keep access and refresh tokens in server-side secrets, never in published JavaScript or JSON. A profile link is not an automatic video feed.

Genres are editorial categories. Control labels appear only where confirmed; no broad mobile, multiplayer, or completion claims are made.

Mobile support has three categories: Mobile-friendly (explicit touch movement/actions or tap-based activities), Desktop only (keyboard-dependent gameplay without a touch alternative), and Not yet verified. These are source-based control checks, not guarantees of performance on every phone. Uncertain games must not be labeled desktop-only just because touch support has not been checked.

Five-star ratings are personal browser-local ratings, not community averages. They are stored under `zappatronic-game-ratings-v1` in localStorage; only integer values 1 through 5 for known games are accepted. Higher ratings sort first, ties preserve the original catalog order, and unrated games follow. Clear removes a rating. If browser storage is blocked, ratings work for the current page and show a not-saved state. Shared ratings require a backend with abuse protection and are not implemented.