# AGENTS.md

Orientation for AI assistants (and humans) working in `realmwalker`, the mobile client of RealmWalker, a location-based fantasy game. The backend is `realmwalker-api` (Rails, `~/code/realmwalker/api`); read its `AGENTS.md` and `docs/` too. For how the repos fit together, read `~/code/realmwalker/AGENTS.md` (a local file, not in git).

More detail:
- [docs/architecture.md](docs/architecture.md): app structure, boot, auth, how the client talks to the API, map and geolocation.
- [docs/combat.md](docs/combat.md): the battle screen, its rules and the battle API.
- [docs/user-guide.md](docs/user-guide.md): what each screen does from a player's point of view, plus bugs and rough edges seen while playing.

## Working agreement

- How Alice likes to work is in `~/code/realmwalker/AGENTS.md`, under Working with Alice. Read it before you change anything.
- The rules for branches, tests, review, merging, dev servers and clean-up are in `~/code/realmwalker/api/AGENTS.md`, under Rules for all repos.
- **The linter must pass before anything is merged into `main` (Alice, 2026-12-28).** Passing means no errors from `npm run lint`. Run it before you send the work to review. If the review leads to no changes, merge without linting again. If it leads to changes, lint once more before merging. This rule is for this repo only. `merge-feature` doesn't run the linter, so do it yourself.
- Don't commit `.DS_Store`, `.idea/`, `*.pem` (local mkcert certificates sit in the repo root) or `www/`. `.gitignore` already covers them.

## Stack

- Angular 21 (NgModules, lazy-loaded page modules, Zone.js change detection via `provideZoneChangeDetection()` in `main.ts`, `strict` + `strictTemplates`), TypeScript 5.9, RxJS 7.5. Still the webpack `browser` builder, not the esbuild `application` builder
- Ionic 9 for UI. NgModule apps import from `@ionic/angular/lazy`, not `@ionic/angular`. Capacitor 9 for native iOS (`ios/`, Swift Package Manager, iOS 16+) and Android (`android/`, Android 8+). App id `app.realmwalker`
- `@auth0/auth0-angular` for login (PKCE, refresh tokens, localStorage cache; native redirect via `@capacitor/browser`)
- `mapbox-gl` 3.x for the map (custom style from Mapbox Studio), imported as `import mapboxgl from 'mapbox-gl'`. Its bundled types need `geojson` in `tsconfig.app.json` `types`
- `@capacitor/geolocation`, haptics, native-audio, status-bar, keyboard
- Google Analytics via `gtag` (`AnalyticsService`), `date-fns`
- Tests: Karma + Jasmine (mostly generated `should create` specs). Lint: ESLint with angular-eslint

## Commands

| Task | Command |
|---|---|
| Dev server (browser) | `ionic serve` (or `npm start`), then https://localhost:8100 (HTTPS, see Local development). In desktop Chrome, emulate a phone viewport |
| Dev server against a phone | `mkcert localhost 127.0.0.1 ::1 <lan-ip>`, then `ionic serve --ssl --external` |
| Run on device with live reload | With the dev server running for a phone, and `ng build` run once: `npx cap run android --url https://<lan-ip>:8100` (or `ios`). On Android 17, first run `adb shell pm grant app.realmwalker android.permission.ACCESS_LOCAL_NETWORK` |
| Put the web app into the native projects, without live reload | `ng build --configuration development && npx cap sync`. A plain `ng build` is the production one, where Auth0 is not filled in yet, so Log in goes nowhere |
| Debug on Android | `chrome://inspect/#devices` |
| Build | `ng build` (production config swaps in `environment.prod.ts`) |
| Tests | `ng test` |
| Tests, once and without a window | `ng test --watch=false --browsers=ChromeHeadless` |
| Merge a finished branch | `~/code/realmwalker/.agent-tools/merge-feature <branch>`, for both repos. See Merging in `realmwalker-api`'s `AGENTS.md` |
| Lint, must pass before a merge (see Working agreement) | `npm run lint`, with Node 24 |

The API must be running at `https://localhost:3001/api` (see `src/environments/environment.ts`) with HTTPS, because the dev server and the device both use HTTPS.

The iOS project takes its native libraries through Swift Package Manager. Open `ios/App/App.xcodeproj`; there is no workspace and no `pod install`. `npx cap sync ios` writes `ios/App/CapApp-SPM/Package.swift`, so don't edit it. `Package.resolved`, inside the Xcode project, pins the versions of libraries from outside `node_modules` and is committed.

## Testing

- **Always test client changes in a browser or emulator before handing them back (Alice, 2026-12-24).** The order is:
  1. Unit tests and the Codex code review pass.
  2. Try the change yourself in Chrome with a phone viewport on wonderland (client at https://localhost:8100, API at https://localhost:3001), or in an emulator. Use the iPhone and Android emulators only for the Mapbox overhaul.
  3. Hand it back to Alice.
- Unit tests stub `ApiService`, `UserService` and `AuthService`, and never call a real API. One spec that doesn't compile stops the whole `ng test` run. `~/code/realmwalker/.agent-tools/merge-feature` runs all of them before a merge.
- Use API calls and automated tests for logic as well. Where a change has nothing to see in the app yet, say so and say how it was tested instead.

## Local development

Learned while debugging a "not connected to game server" problem on 2026-12-13.

| What | Where |
|---|---|
| Client dev server | https://localhost:8100 (`ionic serve`, started from this repo) |
| API, plain HTTP | http://localhost:3000 (Puma's default port) |
| API, HTTPS | https://localhost:3001 (Puma `ssl_bind` in `realmwalker-api/config/puma.rb`). The client uses this one |

- **HTTPS certificates are local mkcert files, one pair per repo, gitignored (`**/*.pem`).**
  - Client: `angular.json` (`serve.options`) expects `./localhost+3.pem` and `./localhost+3-key.pem` in this repo's root. To regenerate, run this in `~/code/realmwalker/client`: `mkcert localhost 127.0.0.1 ::1 <lan-ip>`. Four names make mkcert write exactly the `+3` file names.
  - API: `config/puma.rb` expects `localhost+4.pem` and `localhost+4-key.pem` in the API repo root. Regenerate there with five names, for example `mkcert localhost 127.0.0.1 ::1 <your-LAN-IP> <another-LAN-IP>`.
  - mkcert names files `<first-name>+<number of extra names>`. Changing the number of names changes the file names, and then the config no longer finds them. Run the command in the right repo: running it in the wrong one can overwrite or orphan that repo's certs.
  - mkcert certificates expire after about 2 years and 3 months. The API cert expired on 2026-06-26, and Chrome then showed "Privacy error" on :3001. The client looked fine but never got a response. The current API cert is valid until 2029-03-13. To check: `openssl x509 -in localhost+4.pem -noout -dates`.
  - A broken or missing client cert makes `ionic serve` fail with `error:0480006C:PEM routines::no start line`.
- **The app makes no API calls until you log in with Auth0.** `UserService.autoLogin()` stops with "Auto-login halted: Auth0 not authenticated" in the console. The main menu then shows "Not logged in" and "Not connected to game server". That's expected before login, not a connection fault. The first API call after login is `GET /v1/users/me`.
- Quick checks from the app's devtools console: `fetch('http://localhost:3000/api/v1/users/me')` should return 401 (the server is up, no token). If `https://localhost:3001/...` fails with "Failed to fetch", open it in a tab to see whether the certificate is the problem.
- **Node:** use Node 24 LTS (`.nvmrc`; run `nvm use` in the repo). The Capacitor CLI needs it. Node 19.4 stays the nvm default on wonderland for other projects. Angular 22 will need Node 22.22+ and TypeScript 6.
- **Browser:** Alice runs the services on her Mac "wonderland" and tests in Chrome there. She has more than one machine with a similar name, so an assistant driving Chrome should confirm which browser is on the machine running the services before opening localhost URLs.

## Map of the code (`src/app/`)

| Folder | What's there |
|---|---|
| `services/` | `ApiService` (every HTTP call), `RealmwalkerApiInterceptor` (adds `Geolocation` header, error toasts), `LocationService` (device GPS), `MapService` (Mapbox wrapper), `UserService` (login, current user, preferences), `ModalService`, `NotificationService`, `SoundService`, `AnalyticsService` |
| `models/` | Plain classes built from API JSON (`new MonsterSpawn(data, timeDifference)`). The API sends camelCase thanks to `olive_branch` on the server |
| `pages/main-menu/` | Start screen, login and location permission setup |
| `pages/home/` | The map screen and all modals: character/inventory, journal, events, construction, and one modal per location type under `location-modal/` |
| `components/ending/` | The full-screen look of a battle's ending, and the death dialog |
| `pages/battle/` | Full-screen turn-based battle, route `/battle/:id`. `BattleStory` holds the logic |
| `pages/compendium/` | Monsters, items, weapons, equipment, loot, portraits reference pages |
| `pages/settings/`, `pages/credits/` | Settings drawer, credits |
| `components/` | `typed-text` (text with the colors of damage types, which are in `src/theme/damage-types.scss`), `map-marker` (icon per location), `item-icon`, `item-list` (rows of items found), `modal-header`, `events-toolbar` |
| `features/callback/` | Auth0 redirect callback |

## Conventions

- **Use the Storybook components, and add new ones there before using them in a screen (Alice, 2026-12-27).** So that everyone who works on the game shares one design language. The design rules are the page Design System / Design Rules in Storybook (`src/design/design-rules.mdx`), and only there. To start it, see Component workshop in [README.md](README.md). A change to the components, stories or rules gets a line in [.storybook/CHANGELOG.md](.storybook/CHANGELOG.md).
- **Update the screen map with every change to navigation or modals (Alice, 2026-12-28).** In the same branch. That means a new, removed or renamed screen, another kind of window, or another way in, out or between: buttons, Back, swiping, tapping outside, guards and redirects. The map is the page Screens and Navigation / Screen Map in Storybook. Screens and their ways are in `src/design/screens.ts`, the diagram and the findings in `src/design/screen-map.mdx`, and the pictures in `src/design/screens/`. The tests only notice missing addresses, so check the rest yourself.
- **Templates use `@if`, `@for` and `@switch`**, not `*ngIf`, `*ngFor` or `ngSwitch`. The linter reports the old ones as errors, except in story templates, which it doesn't read. Text directly in a block gets a space on each side. Where that shows, as before a full stop, put it in an `<ng-container>` or on one line with the braces.
- One method per endpoint in `ApiService`, which maps responses into model classes. Components never call `HttpClient` directly.
- Time-sensitive models take `timeDifference` (client minus server clock) so countdowns use server time.
- Icons are SVGs under `src/assets/icon/<category>/<name>.svg`, mostly from game-icons.net. Monster icons are derived from the monster name in kebab case.
- Location modals extend `AbstractLocationModalComponent` and receive `locationId`, `refreshMap`, `changeEquipment` and `openInventory` as component props.
- **Red buttons (tentative, Alice, 2026-12-28).** The rule is on the Design Rules page (`src/design/design-rules.mdx`). In the code: red is Ionic's `danger` color, which is also the brand red `#A5292A`, so `color="danger"` doesn't mean "destructive" here.

## Gotchas

- The battle screen needs the battle API, which is in `main` in `realmwalker-api` since 2026-12-26. See [docs/combat.md](docs/combat.md).
- **Angular 21 defaults to zoneless change detection, but this app still relies on Zone.js.** `main.ts` passes `provideZoneChangeDetection()` and `src/test.ts` does the same for the unit tests. Any other bootstrap, such as a local test entry point with stubbed login, must pass it too: `bootstrapModule(Module, {applicationProviders: [provideZoneChangeDetection()]})`. Without it, modals open empty, views stop updating and the console fills with NG0100 errors (seen on 2026-12-26).
- `environment.ts` sets `mapRefreshRate: 0`, so in development the map never refreshes on a timer. Markers reload only when the map comes to the front (start, or back from another page such as a battle) and when a modal calls `refreshMap()`. Production refreshes every 6 seconds.
- Two independent location sources run at once: `LocationService` (Capacitor, sent to the server) and Mapbox's `GeolocateControl` (browser API, draws the blue dot). They can disagree.
- **The map needs `touch-action: none` (`home.page.scss`).** The locked camera turns `dragPan` off, and Mapbox's CSS then lets the browser scroll with one finger. Chrome sends `pointercancel` after a few pixels, so one-finger rotation moved in small jerks (2026-12-26). Mouse drags don't show this: test map gestures with real touch input, such as `Input.dispatchTouchEvent` over CDP.
- There is no debug or fake location in the client. The server's `?debug` parameter (fixed Oslo location) is not wired up here.
- Public config (Mapbox token, Auth0 client id, GA id) is committed in `src/environments/`. Don't add real secrets there.

## Future work

- **Angular/Ionic upgrade follow-ups** (upgrade to Angular 21, 2026-12-13):
  - `IonicModule` is deprecated in Ionic 9 (console warning). Move to `provideIonicAngular()`.
  - Optional modernisation, deliberately skipped to keep the upgrade small: standalone components, `inject()`, the esbuild `application` builder. The matching angular-eslint rules are turned off in `eslint.config.mjs`.
  - Mapbox GL JS v3 needs WebGL2. iOS 16+ Safari and Chromium 89+ WebViews have it.

- **Overhaul the auth flow** (Alice, 2026-12-13). Things noticed so far, all unchanged:
  - Login runs from three places: `UserService.init()` (an `APP_INITIALIZER`), the native deep-link handler in `app.component.ts`, and `MainMenuPage.nativeLogin()`. Nothing re-runs it from a single auth-state subscription.
  - `MainMenuPage.nativeLogin()` checks `if (this.auth.isAuthenticated$)`. That tests the Observable object itself, so the check is always true.
  - `UserService.getRealmWalkerUser()` returns `true`/`false` from inside `subscribe()`, so `autoLogin()` never actually reports success or failure.
  - The API answers an invalid or expired token with a 500 instead of a 401 (`:err.status` in its `ApiController#authorize`, noticed 2026-12-26). The client then offers to try again, which can't help, so `NoAnswerComponent` also has "Log out".
  - "Connected to game server" on the main menu means "`/users/me` succeeded", not that the server is reachable.
  - `features/callback/` is an empty component, and web login redirects to the site origin, not to it.
  - Old attempts live on the branches `login2`, `login4` and `main_login`.
  - Server-side notes are in `~/code/realmwalker/api/AGENTS.md` under Future work.
- **Finish the Mapbox overhaul** (Alice, 2026-12-13). Most of it is built: see the table in [docs/mapbox.md](docs/mapbox.md). Left:
  - The refresh policy. Production reloads the map every 6 seconds, and nothing refreshes when the player moves.
  - The zoom levels: `minZoom` 10 and start zoom 15.5 in development show much less than the 10 km the server sends.
  - The custom Studio style logged `Source layer "hillshade" does not exist on source "composite"` (seen 2026-12-13, not checked since). It has to be fixed in Mapbox Studio.
- **Design the first-session experience and onboarding** (Alice, 2026-12-13). For example, a new level 1 player can spawn next to a level 14 monster. How to handle that is open: Alice hasn't decided whether difficulty warnings are wanted.
- **Make death a screen with its own route, not a modal** (Alice leans towards it, 2026-12-28, but not now). Respawning would then lead to a freshly reset map, which could save trouble with old state. To weigh:
  - Guards have to keep a dead player on it, like `leaveBattleGuard` (no way out) and `battleGuard` (the way to the map leads back in) do for a battle. `DeathService` must still notice a death on any page, and wait until a battle's story has been told.
  - Ionic keeps the map page alive under other pages, so a new route alone doesn't reset it. Either the page is destroyed, and the map loads again after every death, or the page resets itself in place.
  - Not a difference: the dialog already hides the map, and already comes back after a restart of the app.
- **Credit the icon artists on the credits screen** (on hold, Alice, 2026-12-27). Don't start without her OK.
  - `pages/credits/` now says only "Icons by game-icons.net. Some icons have been altered." It names no artists and no license, and most of the icons are CC BY 3.0, which asks for both.
  - The data is in the `realmwalker-assets` repo, under `metadata/`: 411 of 439 icons have artist, source link, license and changes. 35 of those are marked "inferred", and 28 icons still have no known source.
  - `realmwalker_assets.cli export` there writes an `attribution.json` the screen could be built from.

## Lists bound to Ionic elements

Do not bind a getter that returns a new list or object to a template with `@for` over Ionic elements: each check recreates them, Ionic schedules another check, and the page can freeze (the inventory item sheet did). Work the value out when the data changes and keep it in a field.
