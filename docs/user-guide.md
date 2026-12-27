# Player's-eye guide

What a player sees, from a click-through in desktop Chrome on 2026-12-13 (API on branch `wip/turnbased-combat`). Use it to orient yourself before changing screens. Bugs and rough edges are listed at the end.

## How to run it for a playthrough

- Start the API and the client (see "Local development" in [../AGENTS.md](../AGENTS.md)), then open https://localhost:8100.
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
| Monster | "Encounter": name, level, type, flavour text | **Change equipment**, **Battle!** opens the battle screen, or the battle you're already in. If the fight can't start, a message says why |
| Ley line | "Landmark" with title and text | Nothing yet, only **Journey onwards** (close). **Placeholder** for a future mechanic where players compete for resources. Not final design |
| Runestone | Lore text | **Add to Journal** (counts towards "discovered x/31 runestones") |
| Renewable | Items growing there | **Take all** |
| NPC (shop, castle) | Trade offers | **Buy** and **sell** one item at a time, for gold |
| Battle site | Remains of a fight | **Search the area**, once. The finds go straight into your inventory, and can include what a dead player lost there. The window says how long the site stays. If the site has disappeared meanwhile, a message says so |
| Base | Your storage | Move items between inventory and storage |

## Battle (`/battle/:id`)

Needs the battle API, which isn't merged yet (2026-12-25). See [combat.md](combat.md).

- The monster is at the top with its level, HP and conditions, and you are at the bottom with yours. Below are your moves, each with a line about what it does. One tap plays a move.
- **Colors** tell what kind of damage a number or condition is about: red for wounds and bleeding, green for poison, dark red for necrotic, mint for healing. The same colors are in the log and on the map.
- What happens is then told line by line, like a ticking log: the newest line is at the bottom, and up to three earlier lines sit above it, smaller and fainter. A new line comes every 3 seconds. Tap to skip ahead.
- **Dying**, in a battle or of poison afterwards, opens a full screen with what it cost you: xp, perhaps a level, and items. **Respawn** brings you back to the map with full HP and without harmful conditions. Needs the API branch `wip/death-respawn`.
- **Log** shows every turn so far, and stops the story while it's open. **Flee** ends the battle. Both are at the top.
- Without a connection the screen says "No answer from the server". **Try again** never plays a turn twice. **Abandon battle** gets you out of a broken one.
- **Opening or reloading the game during a battle** first asks whether to **Continue** or **Abandon battle**. Abandoning counts as fleeing. If a battle is stuck without saying so, close and reopen the game.
- When it's over, a victory or escape shows your HP and conditions, which go on in real time: poison can still kill you there. **Journey onwards** leads to the map. After a victory you also see the xp you gained and the loot, which is in your inventory already.

## Other screens

- **Character / Inventory:** name, level, XP bar ("200 XP for next level" at level 1), gold, and the item list with Equipped toggles. A new character starts with Brass Helmet, Leather Armor and Shortsword equipped and 10 gold.
- **Journal:** runestone discovery count. Nothing else yet.
- **Settings:** Sound, Item frames, Map tilt, Conditions on map (below or inside the HP bar), Levels on map, Developer mode, Credits, User ID, **Go to menu screen**, **Log out**.
- **Compendium (`/compendium/...`):** Alice's own developer tool, not a player feature. There's no link to it from the game UI. It lists items, monsters, weapons, equipment, loot and portraits. Tapping a monster in the monsters grid opens everything about it: health, defense, damage, attacks, immunities, resistances, loot and how it spawns. Nothing is hidden, because players don't see it (Alice, 2026-12-27). The items view shows each item's price and bonus, and which monsters drop it, with "add" and remove (red ✕) controls that edit drop tables. Treat those controls as data-changing.

## Bugs and rough edges seen

- No player marker was visible on the map in desktop Chrome, so it's hard to tell where "you" are relative to monsters. Two location sources run side by side. Fixing this is a goal of the Mapbox overhaul (Future work in [../AGENTS.md](../AGENTS.md)).
- At startup the console logs a `GeolocationPositionError`. The first API requests go out before a position is known, so the interceptor warns "not able to get location" and sends them without a `Geolocation` header.
- A level 14 monster (Awakened Book) sits a few hundred metres from a level 1 player. Part of the planned first-session and onboarding design work. Whether to add difficulty warnings is undecided.
- The encounter modal shows no distance and no "too far away" state.
- The character sheet shows HP, but no conditions or ability scores. Conditions show on the map header only.
- Mapbox logs `Source layer "hillshade" does not exist on source "composite"` on load (custom style problem). The app also loads three Mapbox versions. Both belong to the Mapbox overhaul.
- Zooming out is capped early (`minZoom` 10, and the map starts at 15.5), so you only see a small area of the 10 km you've been sent.
