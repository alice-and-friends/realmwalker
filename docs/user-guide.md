# Player's-eye guide

What a player sees, from a click-through in desktop Chrome on 2026-12-13 (API on branch `wip/turnbased-combat`). Use it to orient yourself before changing screens. Bugs and rough edges are listed at the end.

## How to run it for a playthrough

- Start the API and the client (see "Local development" in [../CLAUDE.md](../CLAUDE.md)), then open https://localhost:8100.
- **Emulate a phone viewport** (Chrome DevTools device toolbar). The app is built for a portrait phone screen and works best that way in desktop Chrome.
- The browser must allow location access. Your real position is used as the player's position. There is no fake or debug location in the client.

## Main menu (`/main-menu`)

- Four status lights: device permissions, location service, Auth0 login, and "Connected to game server". The last one only turns green after login, once `GET /v1/users/me` succeeds.
- Buttons: **Log in** (Auth0 redirect), then **Play now** (needs login, a game-server user and location tracking) and **Log out**. **Grant permissions** appears if location is missing.

## Map (`/home`)

- Dark Mapbox map centred on the player, with a header showing **Inventory**, **Journal**, the player's name and level (tap it for the character sheet), and **Settings**.
- Markers come from `GET /v1/home` (everything within 10 km). Monsters are red icons with their level above them (when "Levels on map" is on). Other icons are ley lines (crossed swords, gold), runestones, renewables (gatherable resources), NPC shops and castles, battle sites, and the player's base.
- A blue **hammer button** on the left opens "Build your Home Base". **Establish base here** places the base at your current location (`POST /v1/base`). **Maybe later** closes it.
- A locate button at the bottom right recentres the map.
- With **Developer mode** on, a box at the bottom left shows coordinates, server time, local time and the client/server clock difference.

## Location modals (tap a marker)

| Marker | Modal | What you can do |
|---|---|---|
| Monster | "Encounter": name, level, type, flavour text | **Change equipment**, **Battle!**. Battle calls `POST /v1/battles` and opens `/battle/:id`. **Known: this doesn't work yet**, because the turn-based combat is work in progress and the current API branch has no `/battles` route (404). See [combat.md](combat.md) |
| Ley line | "Landmark" with title and text | Nothing yet, only **Journey onwards** (close). **Placeholder** for a future mechanic where players compete for resources. Not final design |
| Runestone | Lore text | **Add to Journal** (counts towards "discovered x/31 runestones") |
| Renewable | Items growing there | **Take all** |
| NPC (shop, castle) | Trade offers | **Buy** and **sell** one item at a time, for gold |
| Battle site | Remains of a fight | **Search** when searchable (dead players' gear can end up in a dungeon's inventory) |
| Base | Your storage | Move items between inventory and storage |

## Other screens

- **Character / Inventory:** name, level, XP bar ("200 XP for next level" at level 1), gold, and the item list with Equipped toggles. A new character starts with Brass Helmet, Leather Armor and Shortsword equipped and 10 gold.
- **Journal:** runestone discovery count. Nothing else yet.
- **Settings:** Sound, Item frames, Map tilt, Conditions on map (below or inside the HP bar), Levels on map, Developer mode, Credits, User ID, **Go to menu screen**, **Log out**.
- **Compendium (`/compendium/...`):** Alice's own developer tool, not a player feature. There's no link to it from the game UI. It lists items, monsters, weapons, equipment, loot and portraits. The items view shows each item's price and bonus, and which monsters drop it, with "add" and remove (red ✕) controls that edit drop tables. Treat those controls as data-changing.
- **Battle (`/battle/:id`):** the new turn-based battle page, work in progress.

## Bugs and rough edges seen

- **Battle!** gives no feedback when the request fails. The button turns into an empty red bar and the modal stays open (on the current API branch the call is a 404; expected for now, see above).
- No player marker was visible on the map in desktop Chrome, so it's hard to tell where "you" are relative to monsters. Two location sources run side by side. Fixing this is a goal of the Mapbox overhaul (Future work in [../CLAUDE.md](../CLAUDE.md)).
- At startup the console logs a `GeolocationPositionError`. The first API requests go out before a position is known, so the interceptor warns "not able to get location" and sends them without a `Geolocation` header.
- A level 14 monster (Awakened Book) sits a few hundred metres from a level 1 player. Part of the planned first-session and onboarding design work. Whether to add difficulty warnings is undecided.
- The encounter modal shows no distance and no "too far away" state.
- The character sheet shows no HP, conditions or ability scores. HP is new in the turn-based combat system and its design is still open, so showing it waits on that.
- Mapbox logs `Source layer "hillshade" does not exist on source "composite"` on load (custom style problem). The app also loads three Mapbox versions. Both belong to the Mapbox overhaul.
- Zooming out is capped early (`minZoom` 10, and the map starts at 15.5), so you only see a small area of the 10 km you've been sent.
