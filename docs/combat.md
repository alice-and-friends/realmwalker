# Combat in the client

Status as of 2026-12-26 (branch `wip/battle-results`). Read together with `realmwalker-api/docs/combat.md`.

## Summary

The client has a turn-based battle screen, `/battle/:id`. It talks to the battle API below, which is in `main` in `realmwalker-api` since 2026-12-26.

## Old system (removed from the client)

- `MonsterSpawnModal` used to call `GET /monster_spawns/:id/analyze` (odds breakdown: assessment, base chance, modifiers) and `POST /monster_spawns/:id/battle` (one roll), then showed `BattleResultModal` with xp, loot and death results.
- All of it is gone, in the backend too (2026-12-26). The texts and icons of `BattleResultModal` live on in the endings (see below).

## The battle screen

Alice picked wireframe 1L on 2026-12-25. An open scene without panels: the opponent at the top, the player at the bottom, and below it an area of fixed height for the moves. There are no battle animations, only the HP bars move.

Flow:
1. `MonsterSpawnModal.battle()` calls `POST /v1/battles` and opens `/battle/:battleId`. If the player is already in another battle, it opens that one. If the battle can't start, the modal stays open and a toast says why.
2. `BattlePage` loads the battle. A tap on a move sends it at once.
3. The answer holds the events of the turn, the first of which is the line about the move. They are told one at a time, 3 s each, and a tap goes to the next one. HP and conditions change with the event that changes them.
4. After the last event the returned battle becomes the state: the moves come back, or the battle has ended and its ending replaces the scene (see below).

| Part (`src/app/pages/battle/`) | What it does |
|---|---|
| `battle-story.ts` | `BattleStory`: the states (loading, choosing, waiting, failed, telling, ended), all timers and requests. One per page, no DOM |
| `battle.page.*` | The scene and the move area. Opens and closes the story when the page is entered and left |
| `battle-loot/` | The loot of a win |
| `player-status/`, `xp-gained/` | HP, conditions and the death warning, and the xp, on the ending |
| `battle-stats/` | Name, level, HP bar and conditions of one fighter |
| `battle-log-modal/` | The full-screen log. Always dark, also in light mode (Alice, 2026-12-26), so the colors and their shadow work |

**Colors of damage types** (Alice, 2026-12-26). Numbers, type and condition words, and condition icons have the color of their damage type, each number that of its own.
- The rules, with every type and condition everywhere they are shown, are the page Design System / Damage Types and Conditions in Storybook (`src/design/damage-types.mdx`). Add a new type or condition to `src/design/damage-types.ts` too.
- `src/theme/damage-types.scss` has all colors and the shadow, and is the only place that does. Put `class="damage-type"` and `[attr.data-damage-type]` on an element, and its text and icons follow. Type icons and condition icons are drawn in `currentColor` for this.
- The API says what gets a color: it sends each line as text and in `parts`. `<app-typed-text>` (`components/typed-text/`) shows them. Never look for numbers or words in the text here. Without parts (rounds from before 2026-12-26) the text is plain.
- Screen readers get the whole sentence from a visually hidden copy, because they would read the parts one by one.
- Time left stays grey, names of moves white, and the HP bars keep their colors. A critical hit has the color of its type.

Rules worth knowing before changing it:
- **No answer:** after 5 s it says that it takes long. After 15 s, without a connection or on a 5xx, it offers **Try again**, which sends the *same turn and action*. The server returns the stored result if it had played that turn already, so nothing is played twice.
- **Refused:** a 409 has the current battle in it, which replaces the state. Other 4xx load the battle again.
- **The battle requests show their own errors.** They set `CALLER_HANDLES_ERRORS` (`services/http-context.ts`), so the interceptor shows no toast and passes on the whole `HttpErrorResponse`. For all other requests it still passes on only the message.
- **Pausing:** the story waits while the log is open or the page is hidden. Afterwards the current event gets its full 3 s again.
- **Tap guard:** when the screen changes by itself, or the story ends, taps are ignored for 0.3 s. They were meant for what was there before.
- **Ticking log** (Alice picked 11C on 2026-12-27): above the line being told are the last `EARLIER_LINES` (3) of the log, also from turns before, as far as they fit in the area. Older ones are clipped at the top. Screen readers only get the newest. There is no "2 of 4" counter.
- **The line about the move** ("You use Attack.") is the first event of every turn, and in the log. The client shows it before the answer is there, from the action's `announcement`, so the API has the only wording. It has its 3 s and the progress bar from the tap on, while the answer loads behind it, and can be skipped (Alice's idea, 2026-12-30). If the answer starts with something else, because the move wasn't played, that replaces it. Without an answer by then the dots take over, and the story starts as soon as the answer comes. Before, a fast answer replaced the line while it was still arriving, so everything dropped down and rose again. With reduced motion the story starts with the answer.
- **Reduced motion** (`prefers-reduced-motion`): no timer and no progress bar, the player taps through.
- **Leaving** stops everything (an ending stays visible until the page has gone), ignores late answers, and refreshes the user, so the map shows the new HP and conditions.

## Endings

Alice picked 5A (victory), 5C (victory with conditions), 5D (defeat) and 5E (escape) from the sketches on 2026-12-26. The shared parts are in `src/app/components/ending/`: `EndingComponent` (background, title, icon, quote box, a place for details and one for the button), `DeathLossesComponent` and `DeathModalComponent`. The texts are Alice's, from the old `BattleResultModal`.

- **HP and conditions go on in real time after a battle.** `BattlePage` asks for the user as soon as the server has decided the battle, while the last turn is still being told, and then uses `HpRefreshService` until it's left. Dying on the ending opens the death dialog.
- **The warning** that a condition will kill the player comes from `hp.diesInSeconds`. The client doesn't know the damage of a condition, so without that field there is no warning, only the condition.
- **Loot** (Alice picked 9A, 9B and 9E on 2026-12-26) comes with the battle, in `rewards.loot`. The server has already put it into the inventory, so there is nothing to collect, and one tap leads to the map. The key is missing if the player did no damage, and with an older API. Then the screen says nothing about loot. It is shown again for an old battle.
- **The order of a win:** xp and a new level, then the loot, then HP and conditions beside the button, where they never scroll away. With a condition, or more than `ROWS_WITH_QUOTE` rows of loot, the quote goes, the banner shrinks, and only the list scrolls. In a window lower than 560px everything above HP scrolls together.
- **Rows of items** are `ItemListComponent` (`components/item-list/`), also used by the mine or forest window and the battle site.
- **Old battles:** the API sends the HP and conditions of today for a finished battle. They are only shown if the player saw the battle end here, or if `endedAt` is less than 5 minutes ago. A new level is only mentioned in the first case.
- **An old defeat** of a player who has respawned says "You were defeated." and what it cost. A new one looks like the death dialog, which then fades in over it. If the server doesn't answer within 5 s, **Journey onwards** appears, and the map shows the dialog later.
- **Not there on purpose:** how many turns a condition has left (Alice, 2026-12-27: it jumps when a condition is renewed; the API still sends `turnsLeft`), antidotes, and the battle log, so the last turns can't be read again after the end.

## Death and respawning

Alice wants to keep how death worked before the combat rework: the penalties are applied, a dialog tells the player, they acknowledge it, and they respawn with full HP (2026-12-25). It needs the API branch `wip/death-respawn`, whose `docs/death.md` has the rules. With an API that sends none of the new fields, nothing changes.

- **Who is dead:** only the server decides (`dead` in `GET /v1/users/me`). 0 HP alone doesn't open the dialog.
- **`DeathService`** (`services/death.service.ts`) shows the dialog, one at a time. `AppComponent` watches the user all the time, so the dialog opens on any page as soon as a refresh or a refused request says that the user is dead. It closes every open modal, alert, popover and action sheet, and whatever still opens after it. `BattlePage` holds it back (`hold()`) until the last turn has been told. It doesn't hold it back while the server doesn't answer.
- **Dying while something else is open**, such as poison while the player looks at loot: the map refreshes the user whenever a condition is due to change HP (`HpRefreshService`), so the dialog opens without a tap. Only the map and the ending of a battle do this. On other pages the dialog comes with the next change the server refuses, or back on the map.
- **409 `player_dead`:** the API branch `fix/dead-lockdown` refuses every change by a dead player this way, with the `death`. `RealmwalkerApiInterceptor` sees it for all requests and tells `UserService.playerDied`, which marks the user as dead. The caller still gets the error, to clean up, and shows no message of its own (`isPlayerDead`). An answer to a request from before the last respawn is ignored.
- **An old battle keeps its `death`** after the player has respawned. That's why `BattlePage` refreshes the user instead of showing `battle.death`.
- **The dialog** is `DeathModalComponent`, full screen in the look of a defeat in battle. What the death cost is at the bottom, the amulet first because it explains the rest. The API doesn't say which lost item was equipped. **Respawn** brings the player back, and is the only way out: no backdrop, swipe, Escape or hardware back. It isn't in `ModalService`, because anyone who closes the latest modal there would close this one.
- **After respawning**, or when a refresh shows the player alive, the dialog and all other modals close and the map opens. If respawning fails, the dialog stays open for another try, which is safe to repeat.
- **Refreshes sent before the answer to a respawn are ignored** (`UserService.respawn`), because they may still say dead.

## API

| Request | Answer |
|---|---|
| `POST /v1/battles` `{ battle: { opponent_type: 'MonsterSpawn', opponent_id } }` | `{ battleId }`, also for an ongoing battle against the same opponent. 409 `already_in_battle` with the `battleId` of an ongoing battle against another opponent. 422 `cannot_start` with `reason`: `player_down`, `opponent_down`, `opponent_defeated` or `opponent_expired` |
| `GET /v1/battles/:id` | `{ battle }` |
| `POST /v1/battles/:id/actions` `{ action_intent: { action_type_key, inventory_item_id }, turn }` | `{ battle, events: [{ text, parts, player: { hp, conditions }, opponent: { hp, conditions } }] }`. 409 `battle_ended` or `stale_turn` with `{ battle }`. 422 `invalid_move`. 404 if it isn't the player's battle |
| Any change while dead | 409 `player_dead` with `{ death }` |
| `POST /v1/users/me/respawn` | The user, as in `GET /v1/users/me`. Changes nothing for someone alive. 409 `in_battle` during a battle |

- `battle`: `id`, `status` (`ongoing`, `completed`, `abandoned`), `endReason` (`won`, `lost`, `fled`, `abandoned` or null), `turn`, `player`, `opponent`, `availableActions`, `log: [{ turn, lines: [{ text, parts }] }]`, `death` (null if the player survived)
- `parts`: `[{ text, damageType }]`, which joined are the text. `damageType` is only there on what gets a color, and `muted: true` on what is less important and shown in grey, such as "(3 overkill)". Old rounds have no `parts`
- In the API, and optional in the client: `battle.rewards: { xpGained, levelBefore, levelAfter }` (null unless won), `battle.endedAt` (ISO time), and in `GET /v1/users/me` `hp.diesInSeconds` (null if the active conditions won't kill the player)
- `death`, here and in `GET /v1/users/me` next to `dead`: `xpLost`, `levelBefore`, `levelAfter`, `itemsLost: [{ name, quantity, text }]` (`text` is what to show, such as "3 Small Emeralds" or "an Opal"), `amuletUsed` (its name or null), `diedAt`
- Fighter: `id`, `name`, `level`, `hp`, `maxHp`, `icon`, `conditions: [{ key, name, stacks, damageType, turnsLeft }]`. The conditions have the other fields of `/users/me` too, but in battle only turns count. `opponent` is null once its monster spawn is gone. Without an `icon`, the monster's icon comes from its name.
- Action: `key`, `name`, `description`, `descriptionParts`, `announcement` (`{ text, parts }`, the line its turn starts with), `inventoryItemId`, `disabled`. Moves that aren't possible are left out or `disabled`. Fleeing is the action with key `flee`.
- Monsters only use Unarmed Strike for now (Alice, 2026-12-25).

## Later

Suggestions, not agreed work.

1. **Resume:** nothing sends the player back to an ongoing battle after a restart of the app, until they tap **Battle!** again.
2. **The map after a win:** the map loads `GET /v1/home` again every time it comes to the front, and the marker of a monster spawn that is now `defeated` becomes a battle site (`MapMarkerComponent.drawIcon()`). This needs the API to mark the monster spawn as defeated when a battle is won. An `active` monster spawn with 0 HP keeps its monster marker; "Battle!" is then refused (`opponent_down`), which closes the modal and reloads the map.
3. **PvP:** needs polling or a push for the other player's turn.
4. **Background variants:** Alice wants to try a few different ones later, maybe following the moon cycle, since some events depend on it (2026-12-25). The background is only CSS: `.scene`, `.mountains` and `.ground` in `battle.page.scss`. To settle first: the server's "Full moon" event is the 13th to the 15th of each calendar month (`Event::FULL_MOON`), not the real moon. A moon drawn from the real phase would often not match the event. The battle API sends no events, but `GET /v1/home` sends the active ones (`events.active`), including "Night time".
5. **Bargaining after a death** that decides the losses and how the player respawns (Alice, 2026-12-26).
