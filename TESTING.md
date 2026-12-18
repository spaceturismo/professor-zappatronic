# Browser Checks

Install the locked dependencies with `npm ci`. Tests use an installed Google Chrome browser. The Gamepad API requires a supported browser and secure context (HTTPS or localhost).

Serve the repository root with a static HTTP server. Set `CHECKLIST_BASE` to its URL; the default is `http://127.0.0.1:8801`. Run `npm run test:controller`, `npm run test:checklist` and `npm run test:phone`. The controller suite simulates standard-mapped gamepads, not physical console hardware. `PLAYWRIGHT_MODULE` remains an optional dependency override.

Run `npm run test:mobile` for the self-hosting catalog layout/startup audit. It writes screenshots and results to the system temporary directory and exits nonzero for failed HTTP responses, launch checks, runtime errors, script requests or page overflow. `MOBILE_AUDIT_WIDTHS` and `MOBILE_AUDIT_SLUGS` can narrow the run. Run `node scripts/check-audit-results.cjs` to check failure detection independently.

Controller navigation uses the D-pad or left stick and A/Cross to activate controls. A/Cross enters or leaves dropdown editing, directions change the option, and B/Circle leaves editing. Text entry still needs a keyboard or browser input method. View/Select switches player input mode. Heartbox uses the shared keyboard adapter; Photon retains its own native controller menus and gameplay. Other games are not certified controller-playable. Physical console browsers, full campaigns and sustained performance require separate testing.