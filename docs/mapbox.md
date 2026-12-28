# Mapbox overhaul: findings and proposed plan

Status: **mostly built** (checked against the code on 2026-12-26). The rest of this file is the proposal from 2026-12-13, kept as background. "Today" in it means that date.

| Step | State |
|---|---|
| 1. One Mapbox build | Done. The CDN tags are gone and the CSS comes from npm |
| 2. Map lifecycle | Done. `HomePage.ngOnDestroy` clears the timer and destroys the map and the markers |
| 3. One location source | Done. `LocationService.position$` moves our own player marker, and `GeolocateControl` is gone |
| 4. Startup ordering | Done. The interceptor waits up to 10 s for the first fix |
| 5. Marker diffing and refresh policy | Markers are updated in place. The refresh policy is unchanged: every 6 s in production, no timer in development |
| 6. Mapbox GL JS v3 | Done (3.37) |
| 7. Hillshade layer and zoom levels | Not checked. The zoom levels in `environments/` are unchanged |

"Working around the WIP" no longer applies: the `zoomOut` stub was empty and has been discarded.

Goals (Alice): load a single Mapbox GL version, and show the player's position on the map, desktop included.

## What the code does today

Read from `src/index.html`, `services/map.service.ts`, `services/location.service.ts`, `services/realmwalker-api-interceptor.service.ts`, `pages/home/home.page.ts`, `app.module.ts`, `environments/`.

### Three Mapbox builds at once
- `index.html` loads `mapbox-gl.js` **v1.0.0** from the CDN (sets `window.mapboxgl`, which nothing uses), plus the **v1.0.0** CSS and the **v2.3.1** CSS.
- The code imports the npm package, installed at **2.15.0**, so that is the JS that actually runs.
- `angular.json` includes no Mapbox CSS, so 2.15 runs with v2.3.1 CSS overridden by v1.0.0 CSS (v1 loads last). Controls and the user-location dot are styled by the wrong version. This probably explains part of the "no player dot" problem. It's a hypothesis, to be checked in Chrome.

### Two location sources
- `LocationService` (Capacitor Geolocation: native GPS on iOS and Android, `navigator.geolocation` on web) feeds the `Geolocation` header and `locationGuard`. It exposes plain `latitude`/`longitude` fields and has no observable, so nothing can react to a move.
- `MapService` adds Mapbox's `GeolocateControl`, which runs its own `navigator.geolocation` watch and draws the blue dot. On native this is the web view's geolocation rather than the native plugin, so the two can differ in accuracy and timing.
- `GeolocateControl` can't be fed positions from outside, so it can't simply reuse `LocationService`.

### Map lifecycle bugs (new findings)
- `MapService` is a root singleton that keeps `map` and `geolocateControl`. When `/home` is opened a second time a new map is created, but `addGeolocateControl` skips because `geolocateControl` is already set, so **the new map gets no location control and no dot**.
- `HomePage.ngOnDestroy` never calls `map.remove()` and never clears the refresh `setInterval`. In production (6 s refresh) the timer keeps calling `/home` after leaving the page, and stacks up on each revisit.
- Every refresh calls `viewContainerRef.createComponent(MapMarkerComponent)` for every location and never destroys the old component refs. Markers are removed from the map, but the Angular components leak.

### API calls before there is a position
- `app.module.ts` has two `APP_INITIALIZER`s, `UserService.init` and `LocationService.init`, and Angular runs them in parallel. `UserService.autoLogin` calls `GET /users/me` while `LocationService` is still waiting for its first fix, so the interceptor warns and sends no `Geolocation` header.
- On web, `LocationService.init` only starts tracking if permission is already granted. Otherwise tracking starts from the main menu's permission step.

### Smaller items
- Markers are rebuilt from scratch from `GET /home` on every refresh. `mapRefreshRate` is 0 in dev (never refreshes) and 6 s in prod. Nothing refreshes when the player moves.
- The custom Studio style logs `Source layer "hillshade" does not exist on source "composite"`. This comes from the style in Mapbox Studio, not from the code: a layer points at a `hillshade` source layer (from Mapbox Terrain) that the style's composite source doesn't include.
- `minZoom` 10 and start zoom 15.5 in dev (8 and 12 in prod) show much less than the 10 km the server sends.
- `import * as mapboxgl from 'mapbox-gl'` pulls a CommonJS/UMD build, hence Angular's warning on every build.
- `services/map.service.ts` contains uncommitted WIP from Alice (a `zoomOut` handler stub). Several steps below need to change this file (see "Working around the WIP").

## Target version and setup

**Recommendation: Mapbox GL JS v3 (latest is 3.37.0, released 2026-12-10), from npm only.**

- Remove all three CDN tags from `index.html`. Load the CSS from `node_modules/mapbox-gl/dist/mapbox-gl.css` through `angular.json` `styles`, so JS and CSS always match.
- v3 ships its own TypeScript types, so `@types/mapbox-gl` goes away. Use `import mapboxgl from 'mapbox-gl'`. v3's package is still a UMD build, so add `mapbox-gl` to `allowedCommonJsDependencies` if the warning remains.
- v3 works with custom Studio styles like Alice's. It needs WebGL 2, which current iOS and Android web views have. Billing is per map load, same as v2.
- Risk: the v3 types may need a newer TypeScript than the 5.1.6 Angular 16 uses. If so, we stay on 2.15 until an Angular upgrade.

Alternatives, if Alice prefers:
- **Stay on 2.15.0** (already installed) and just remove the CDN tags. Least work, but 2.x no longer gets features.
- **MapLibre GL JS** (open-source fork, latest 6.22.0). No Mapbox licence or token, but `mapbox://` styles and Mapbox-hosted tiles need replacing, which is a much bigger job.

## One location source

**Proposal: `LocationService` becomes the only source. Drop `GeolocateControl` and draw the player with our own marker.**

- `LocationService` gets a `position$` observable (a `BehaviorSubject` of position plus accuracy and timestamp) and a `firstFix` promise, while keeping `latitude`/`longitude` so existing code keeps working.
- `MapService` subscribes and moves a player `mapboxgl.Marker` with a custom element. That works the same on desktop, iOS and Android, and the player marker can look like part of the game rather than a blue dot. **What it looks like is Alice's design call** (avatar, accuracy ring or not, heading arrow or not).
- A custom recentre button replaces the control's button, and follow mode can come back later if wanted.
- Desktop testing: Chrome's DevTools Sensors panel can fake a location, so the marker can be tested anywhere. Wiring up the server's `?debug` location is a separate, optional step.

## Wait for a position before calling the API

**Proposal:** in `RealmwalkerApiInterceptor`, wait for `LocationService.firstFix` (with a timeout of about 10 s) before sending an API request, then add the header. After the timeout, send without it as today. This fixes the startup race without reordering the initializers, and it doesn't touch `api.service.ts`, which has Alice's WIP.

## Markers

**Proposal:** keep a map of markers keyed by location id. On each refresh, add new ones, remove gone ones, update changed ones, and destroy removed component refs. The refresh policy is up to Alice. My suggestion is a timed refresh in dev too, plus a refresh when the player has moved more than some distance.

## Order of steps

Each step is its own small branch, needs Alice's OK, and is tested in Chrome with a phone viewport on "wonderland".

1. **One Mapbox build.** Remove the CDN tags and load the CSS from npm (still 2.15). Check in Chrome whether the player dot and controls look right after that.
2. **Map lifecycle.** `map.remove()`, clear the timer, reset `MapService` on destroy, destroy marker components.
3. **One location source.** `position$` and `firstFix`, our own player marker, recentre button, remove `GeolocateControl`. **Needs the iPhone and Android emulators.**
4. **Startup ordering.** The interceptor waits for the first fix. Emulators again, because native permission timing differs.
5. **Marker diffing and refresh policy.**
6. **Upgrade to Mapbox GL JS v3.** Types, import, CommonJS warning. Emulators again.
7. **Outside the code, Alice's calls:** fix the hillshade layer in Mapbox Studio (remove the layer, or add Mapbox Terrain to the style's sources), and choose the zoom levels, which are a game-design question (how far the player can see).

## Working around the WIP

Steps 2 and 3 change `map.service.ts`, which has Alice's uncommitted edit. A new branch in the same folder would carry her uncommitted files along. Options:
- **(Recommended) a separate git worktree**, such as `~/code/realmwalker/client/.claude/worktrees/mapbox`, on its own branch from `main`. Her working tree stays untouched. The worktree needs its own `npm install`.
- Alice commits or stashes her WIP first.

## Open questions for Alice

1. Mapbox v3 (recommended), stay on 2.15, or MapLibre?
2. OK to work in a separate worktree?
3. Player marker look (can wait until step 3).
4. Refresh policy and zoom levels (can wait until steps 5 and 7).
