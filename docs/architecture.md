# Client architecture

Status as of 2026-12-13. Branch `main`, last commit `293d718` "Damage type icons" (2025-06-14), plus uncommitted battle and compendium work. Other branches: `login2`, `login4`, `main_login`, `menu_art`, `trading`.

## Boot sequence

1. `AppModule` registers two `APP_INITIALIZER`s:
   - `UserService.init()` tries an automatic login. If Auth0 says the user is authenticated, it calls `GET /v1/users/me` and stores the result as `activeUser`.
     - Only a 401, or Auth0 saying that a new login is needed, logs the player out. After anything else (no connection, no answer within 30 s, a 5xx) `AppComponent` shows `NoAnswerComponent` in place of the pages: "Try again" asks again. The address stays, and the page there starts afresh once the server has answered.
     - Later in the session the same two cases log out too (`UserService.loginRejected`). Logging in again leads back to an unfinished battle. Auth0's client renews the access token by itself, with the refresh token, for the first request from 60 s before it expires.
   - `LocationService.init()` checks location permission. If it's already granted, it reads one position and starts `watchPosition`.
2. The default route `''` redirects to `/main-menu`. The main menu handles login (Auth0, with a native browser flow on iOS and Android) and the location permission request.
3. **An unfinished battle comes first.** `GET /users/me` names it (`battle`), and `UserService.battle` holds it. The battle page updates that sooner: when it opens a battle, and as soon as the last turn has been played, before the player can leave.
   - When the app starts or the player logs in, at any address, `AppComponent` shows `UnfinishedBattleComponent` in place of the pages (`UserService.unfinishedBattle`): "Continue" or "Abandon battle". It's also the way out of a battle that is broken without an error, so it uses only `GET /users/me` and never loads the battle. For the same reason `AppComponent` shows no page at a battle's address until the first `GET /users/me` has been answered (`checkingBattle`).
   - `AbandonBattleComponent` asks to confirm, then calls `POST /battles/:id/abandon`. It believes that the battle is over only when the server says so. The battle page offers it too, below "Try again".
   - `battleGuard` on `main-menu` and `home` leads back into the battle.
   - `leaveBattleGuard` refuses every way out of `/battle/:id` while the battle goes on, so Back does nothing there, except closing the log. It also asks the server whether the battle is over, for example in another tab. Then the page shows the ending.
   - The router runs with `canceledNavigationResolution: 'computed'`. Without it, a refused Back would overwrite the map's entry in the browser history.
   - Going back over a page load can show a frozen copy of the app (bfcache). `AppComponent` then reloads it, so the rules above apply.
   - `BattleStripComponent` on the map is a failsafe, for a battle that started in another tab.
4. `/home` (the map) requires `AuthGuard` and `locationGuard`. The latter bounces to `/` when `LocationService` has no latitude and longitude yet.

Routes: `main-menu`, `home`, `battle/:id`, `compendium/...`, `settings`, `credits`, `callback`. All are lazy-loaded modules with `PreloadAllModules`.

## Talking to the API

- Base URL: `environment.realmwalkerApi.host` (`https://localhost:3001/api` in development). All calls are under `/v1/...` and live in `services/api.service.ts`.
- Two HTTP interceptors run on every request:
  - Auth0's `AuthHttpInterceptor` adds `Authorization: Bearer <access token>` for URLs matching `${host}/*`.
  - `RealmwalkerApiInterceptor` adds `Geolocation: "<latitude> <longitude>"` from `LocationService` (latitude first, matching the server). It shows a toast for network errors and 5xx responses.
- Responses come back in camelCase. Requests are sent in snake_case by hand (`{ battle: { opponent_type, opponent_id } }`), and `olive_branch` on the server also accepts camelCase.
- Server time: `GET /v1/time` and `serverTime` in the `/home` response update `ApiService.timeDifference`. Models use it for countdowns (expiring monster spawns, renewables, events).
- Everything is request and response. There is no WebSocket or Action Cable client.

Endpoints in use:

| Area | Calls |
|---|---|
| World | `GET /home` (events and locations within vision radius), `GET /realm_locations` |
| User | `GET /users/me`, `PATCH /users/me/preferences` |
| Inventory | `GET /inventory`, `POST /inventory/set_equipped`, `PATCH /inventory_items/:id` |
| Locations | `GET /monster_spawns/:id`, `POST /monster_spawns/:id/search`; `GET/POST` for `npcs` (buy, sell), `renewables` (collect_all), `runestones` (add_to_journal), `ley_lines` (capture), `base` |
| Journal, compendium | `GET /journal/runestones`, `GET /compendium/{monsters,items,portraits}` |
| Combat | `POST /battles`, `GET /battles/:id`, `POST /battles/:id/actions`, `POST /battles/:id/abandon` (see combat.md) |

## HP

- `User.hp` comes from `GET /users/me` (fields in the API's `docs/conditions.md`). It's optional: without it the bar is hidden.
- **Prediction:** `services/hp-prediction.ts` has the maths as pure functions. Between responses the client only counts basic regeneration, from `hp.progress` and `hp.regenPerHour`. Condition damage is never predicted. The server's value wins, except that a response behind only because of latency (up to 2 s of regeneration, under 1 HP) doesn't make the number step back (`hpAnchor`). Times count from when the response arrived, so `timeDifference` isn't used.
- **`HpBarComponent`** (`app-hp-bar`) draws it, updating itself once a second: compact in the map header, `detailed` with a countdown on the character sheet.
- **Conditions on the map header** come from `User.conditions`, one per type. `HpBarComponent` draws them too, so they share its timer. The device setting "Conditions on map" (`DeviceSettingsService.conditionDisplay`) picks chips below the bar (default) or icons inside it. Formatting, icons and the local countdown are pure functions in `services/condition-display.ts`; give a new condition type an icon there. Their colors come from `damageType` and `src/theme/damage-types.scss` (see [combat.md](combat.md)). Inside the bar each icon is on a dark disc, so its color shows on the red. The chips hang over the map and let touches through.
- **`HpRefreshService`** runs while the map page is in front. It calls `UserService.refresh()` when `nextChangeInSeconds` has passed (at least 2 s apart, slower after failures, not while hidden) and when the app comes back to the foreground. The character sheet also refreshes when it opens.
- **`UserService.refresh()`** replaces `activeUser`, so read it live instead of copying it. Refreshes never overlap, and a late or outdated answer is dropped. A failed one changes nothing and doesn't log out.

## Map and geolocation

- **`LocationService`** wraps `@capacitor/geolocation`: high accuracy, 10 s timeout, 30 s maximum age. `watchPosition` updates `latitude` and `longitude` inside `NgZone`. These values feed the `Geolocation` header and `locationGuard`. Nothing pushes position changes to the server. The server only learns the new position on the next request.
- **`MapService`** creates the `mapboxgl.Map` (custom Mapbox Studio style, zoom 15.5 in development, min zoom 10, max zoom 17). On load it adds a `GeolocateControl` with `trackUserLocation` and triggers it. That control uses the browser's geolocation, separate from `LocationService`. The hooks that would lock panning and zooming while tracking are commented out, so the map can be panned freely.
- **`HomePage`** calls `api.home()`, keeps the `locations` list, and for each one creates a `MapMarkerComponent` dynamically and passes its DOM element to `MapService.addMarker` (`setLngLat([longitude, latitude])`). Each refresh updates the markers in place: new locations get one, missing ones lose theirs. In development the map only refreshes when it comes to the front or a window asks for it (`mapRefreshRate` 0); in production every 6 s.
- **`MapMarkerComponent`** picks an icon by location type and status (monster SVG for active monster spawns, battle site for defeated ones, shop type for NPCs, and so on). It can show monster spawn level if the user preference is on. With `expiresAt` it shows a countdown (`CountdownPipe`). At 00:00 `HomePage` takes the marker off the map, without waiting for `/home`, which can list the location for some seconds longer.
- **Clicking a marker** opens a modal chosen by type: `MonsterSpawnModal` (active monster spawn), `BattleSiteModal` (defeated monster spawn), `NpcModal`, `LeyLineModal`, `RenewableModal`, `RunestoneModal`, `BaseModal`. Modals are bottom sheets with breakpoints, opened through `ModalService`. If the server says that a monster or battle site is gone (410), its window says so, closes, and refreshes the map.
- The map has no interaction range in the client. The server decides what is reachable.

## Native shells

`android/` and `ios/` are Capacitor projects. `capacitor.config.ts` only sets `appId`, `appName` and `webDir: 'www'`. The Auth0 native redirect URI is `app.realmwalker://<auth0-domain>/capacitor/app.realmwalker/callback`.
