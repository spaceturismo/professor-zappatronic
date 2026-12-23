# Browser Checks

## Page Improvements

Run `npm run test:improvements` for self-hosted checks of favorites/recent-player visits, URL filters, safe new-profile export/import, invalid import rejection, clipboard success/fallback, media activation and 390/1280px layouts. TikTok is replaced with a deterministic fixture; real external playback is not certified. Screenshots are written to the system temporary directory.

Favorites and the last 50 player visits are browser-local and profile-scoped, separate from ratings and in-game saves. Recently played means the catalog player was opened, not campaign progress or completion. Profile JSON imports create a new profile and never replace the current one. Files are limited to 100KB and validated before saving. Exports contain site ratings, favorites and history, not credentials or game saves. Keep exports private if browsing history is sensitive.

Search, genre, mobile, collection and controller filters are encoded in URL query parameters; typing updates the current history entry. Controller filtering includes only Heartbox shared input paths and Photon native menu activation covered by existing tests, not full controller campaign certification. Music embeds load only after selection; direct title links remain available without JavaScript. Bug reports offer clipboard copy and a selectable-text fallback.

## Diagnostics And Backups

Run `npm run diagnose` for standalone JavaScript syntax, duplicate catalog slugs, missing catalog targets/images, source size totals and the ten largest files. This does not execute games, parse inline HTML scripts or prove full link accessibility.

Run `npm run stress` for a self-hosted localhost browser soak: two rounds, two concurrent browser contexts, phone/desktop viewports, homepage, readable catalog and Heartbox player, each followed by a reload. Error catchers record uncaught exceptions, crashes, console errors, same-origin failed requests and HTTP errors, navigation failures and horizontal overflow. Failures exit nonzero. Timings are observations, not performance certification. TikTok and the homepage intro are suppressed for deterministic runs; other external assets still need internet access.

Each job now runs two interaction/reload cycles by default. Player cycles exercise zoom, pan and controller toggles and assert their reset states. Every cycle resizes between phone and desktop widths and checks horizontal overflow; other pages are scrolled end-to-end. Frame readiness waits past meta-refresh redirects before reloading.

Use `npm run stress:extended` for three rounds, three cycles and additional Orb Runner and Photon startup targets (15 jobs, 45 reloads). `--cycles` accepts 1-10; for example, `npm run stress -- --rounds 2 --cycles 4 --workers 2`. Sessions are fresh per job, so this is reload/interaction stress rather than a long-lived gameplay leak test.

Test-only probes run in every frame and collect unhandled promise rejections, failed resource elements (including images), CSP violations and WebGL context-loss events. Reports include per-frame DOM node counts, available Chrome heap-size readings and long-task counts/durations before and after reloads. These measurements have no automatic leak/performance thresholds. Probe collection failures are reported rather than silently skipped. Existing uncaught exceptions, request failures, console errors and HTTP failures remain enabled.

Run `npm run test:catchers` to prove catcher behavior with real missing-image HTTP errors, iframe exceptions and rejected promises, plus simulated CSP/WebGL events. This fixture does not prove actual GPU exhaustion or CSP enforcement. Resource error records omit source URLs; frame and network URLs omit query strings, but application messages may still contain sensitive text. No instrumentation is injected into the published site.

Use `npm run stress -- --rounds 3 --workers 2 --slugs orb-runner,photon-arena` to expand coverage. Limits are ten rounds, four workers and 200 jobs. The runner cannot target the live website and adds no production telemetry. It checks startup/reload stability, not campaign gameplay or physical controller hardware.

JSON reports and snapshots go to `zappatronic-diagnostics` in the system temporary directory by default. Use `--output D:/ZappatronicChecks` to keep results on a durable local/external drive. Reports can contain application error text; review them before sharing.

Run `npm run backup -- --output D:/ZappatronicBackups` to create a new timestamped source snapshot with per-file SHA-256 hashes and a manifest checksum. It includes pending source changes but excludes Git internals, dependencies, symlinks, conventional `.env` files and private-key files. It does not include browser saves, profiles, credentials, Git history or remote data. Secrets stored in other source files are not automatically detected. No snapshots are automatically deleted; choose a durable destination and keep a second off-machine copy.

Run `npm run backup:verify -- --snapshot D:/ZappatronicBackups/backup-TIMESTAMP` to check integrity. Run `npm run backup:restore -- --snapshot D:/ZappatronicBackups/backup-TIMESTAMP --to D:/RestoredZappatronic` to restore into a destination that does not already exist. Verification runs before restoring; existing working files are never overwritten. Reinstall dependencies with `npm ci` in the restored copy. Checksums detect corruption, not malicious replacement of both files and manifest.

Run `npm run test:diagnostics` for fixtures covering error detection, path safety, backup round trips, overwrite refusal and corrupted snapshots. Existing controller, checklist, phone and mobile suites remain separate deeper behavior checks.

## Existing Browser Suites

Install the locked dependencies with `npm ci`. Tests use an installed Google Chrome browser. The Gamepad API requires a supported browser and secure context (HTTPS or localhost).

Serve the repository root with a static HTTP server. Set `CHECKLIST_BASE` to its URL; the default is `http://127.0.0.1:8801`. Run `npm run test:controller`, `npm run test:checklist` and `npm run test:phone`. The controller suite simulates standard-mapped gamepads, not physical console hardware. `PLAYWRIGHT_MODULE` remains an optional dependency override.

Run `npm run test:mobile` for the self-hosting catalog layout/startup audit. It writes screenshots and results to the system temporary directory and exits nonzero for failed HTTP responses, launch checks, runtime errors, script requests or page overflow. `MOBILE_AUDIT_WIDTHS` and `MOBILE_AUDIT_SLUGS` can narrow the run. Run `node scripts/check-audit-results.cjs` to check failure detection independently.

Controller navigation uses the D-pad or left stick and A/Cross to activate controls. A/Cross enters or leaves dropdown editing, directions change the option, and B/Circle leaves editing. Text entry still needs a keyboard or browser input method. View/Select switches player input mode. Heartbox uses the shared keyboard adapter; Photon retains its own native controller menus and gameplay. Other games are not certified controller-playable. Physical console browsers, full campaigns and sustained performance require separate testing.