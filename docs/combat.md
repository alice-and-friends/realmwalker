# Combat in the client

Status as of 2026-12-25 (branch `wip/battle-screen`). Read together with `realmwalker-api/docs/combat.md`.

## Summary

The client has a turn-based battle screen, `/battle/:id`. It talks to the battle API below, which is built at the same time in `realmwalker-api`. Until that is merged, the screen has only been tested against a mock.

## Old system (removed from the client)

- `DungeonModal` used to call `GET /dungeons/:id/analyze` (odds breakdown: assessment, base chance, modifiers) and `POST /dungeons/:id/battle` (one roll), then showed `BattleResultModal` with xp, loot and death results.
- All of it is commented out in `api.service.ts`, `dungeon-modal.component.ts` and its HTML. `BattleResultModal` and `BattleResult` are used again, but only for death (see below). `BattlePrediction` still exists but is unused. The backend still serves both endpoints.
- The parts of `BattleResultModal` for a victory and an escape are worth reusing for the end of a turn-based fight (loot, xp).

## The battle screen

Alice picked wireframe 1L on 2026-12-25. An open scene without panels: the opponent at the top, the player at the bottom, and below it an area of fixed height for the moves. There are no battle animations, only the HP bars move.

Flow:
1. `DungeonModal.battle()` calls `POST /v1/battles` and opens `/battle/:battleId`. If the player is already in another battle, it opens that one. If the battle can't start, the modal stays open and a toast says why.
2. `BattlePage` loads the battle. A tap on a move sends it at once.
3. The answer holds the events of the turn. They are told one at a time, 3 s each, and a tap goes to the next one. HP and conditions change with the event that changes them.
4. After the last event the returned battle becomes the state: the moves come back, or the battle has ended and **Back to the map** appears.

| Part (`src/app/pages/battle/`) | What it does |
|---|---|
| `battle-story.ts` | `BattleStory`: the states (loading, choosing, waiting, failed, telling, ended), all timers and requests. One per page, no DOM |
| `battle.page.*` | The scene and the move area. Opens and closes the story when the page is entered and left |
| `battle-stats/` | Name, level, HP bar and conditions of one fighter |
| `battle-log-modal/` | The full-screen log |

Rules worth knowing before changing it:
- **No answer:** after 5 s it says that it takes long. After 15 s, without a connection or on a 5xx, it offers **Try again**, which sends the *same turn and action*. The server returns the stored result if it had played that turn already, so nothing is played twice.
- **Refused:** a 409 has the current battle in it, which replaces the state. Other 4xx load the battle again.
- **The battle requests show their own errors.** They set `CALLER_HANDLES_ERRORS` (`services/http-context.ts`), so the interceptor shows no toast and passes on the whole `HttpErrorResponse`. For all other requests it still passes on only the message.
- **Pausing:** the story waits while the log is open or the page is hidden. Afterwards the current event gets its full 3 s again.
- **Tap guard:** when the screen changes by itself, or the story ends, taps are ignored for 0.3 s. They were meant for what was there before.
- **Reduced motion** (`prefers-reduced-motion`): no timer and no progress bar, the player taps through.
- **Leaving** stops everything, ignores late answers, and refreshes the user, so the map shows the new HP and conditions.
- Text such as "You won." is a placeholder.

## Death and respawning

Alice wants to keep how death worked before the combat rework: the penalties are applied, a dialog tells the player, they acknowledge it, and they respawn with full HP (2026-12-25). It needs the API branch `wip/death-respawn`, whose `docs/death.md` has the rules. With an API that sends none of the new fields, nothing changes.

- **Who is dead:** only the server decides (`dead` in `GET /v1/users/me`). 0 HP alone doesn't open the dialog.
- **`DeathService`** (`services/death.service.ts`) shows the dialog, one at a time. `AppComponent` watches the user all the time, so the dialog opens on any page as soon as a refresh or a refused request says that the user is dead. It closes every open modal, alert, popover and action sheet, and whatever still opens after it. `BattlePage` holds it back (`hold()`) until 1.5 s after the end of the battle, so that "You were defeated." can be read first. It doesn't hold it back while the server doesn't answer. A battle can be won and still kill the player.
- **Dying while something else is open**, such as poison while the player looks at loot: the map refreshes the user whenever a condition is due to change HP (`HpRefreshService`), so the dialog opens without a tap. Only the map does this. On other pages the dialog comes with the next change the server refuses, or back on the map.
- **409 `player_dead`:** the API branch `fix/dead-lockdown` refuses every change by a dead player this way, with the `death`. `RealmwalkerApiInterceptor` sees it for all requests and tells `UserService.playerDied`, which marks the user as dead. The caller still gets the error, to clean up, and shows no message of its own (`isPlayerDead`). An answer to a request from before the last respawn is ignored.
- **An old battle keeps its `death`** after the player has respawned. That's why `BattlePage` refreshes the user instead of showing `battle.death`.
- **The dialog** is `BattleResultModal`. It leaves out what the death didn't cost. **Ok** respawns, and is the only way out: no backdrop, swipe, Escape or hardware back. It isn't in `ModalService`, because anyone who closes the latest modal there would close this one.
- **After respawning**, or when a refresh shows the player alive, the dialog and all other modals close and the map opens. If respawning fails, the dialog stays open for another try, which is safe to repeat.
- **Refreshes sent before the answer to a respawn are ignored** (`UserService.respawn`), because they may still say dead.

## API

| Request | Answer |
|---|---|
| `POST /v1/battles` `{ battle: { opponent_type: 'Dungeon', opponent_id } }` | `{ battleId }`, also for an ongoing battle against the same opponent. 409 `already_in_battle` with the `battleId` of an ongoing battle against another opponent. 422 `cannot_start` with `reason`: `player_down`, `opponent_down`, `opponent_defeated` or `opponent_expired` |
| `GET /v1/battles/:id` | `{ battle }` |
| `POST /v1/battles/:id/actions` `{ action_intent: { action_type_key, inventory_item_id }, turn }` | `{ battle, events: [{ text, player: { hp, conditions }, opponent: { hp, conditions } }] }`. 409 `battle_ended` or `stale_turn` with `{ battle }`. 422 `invalid_move`. 404 if it isn't the player's battle |
| Any change while dead | 409 `player_dead` with `{ death }` |
| `POST /v1/users/me/respawn` | The user, as in `GET /v1/users/me`. Changes nothing for someone alive. 409 `in_battle` during a battle |

- `battle`: `id`, `status` (`ongoing`, `completed`, `abandoned`), `endReason` (`won`, `lost`, `fled`, `abandoned` or null), `turn`, `player`, `opponent`, `availableActions`, `log: [{ turn, lines }]`, `death` (null if the player survived)
- `death`, here and in `GET /v1/users/me` next to `dead`: `xpLost`, `levelBefore`, `levelAfter`, `itemsLost: [{ name, quantity }]`, `amuletUsed` (its name or null), `diedAt`
- Fighter: `id`, `name`, `level`, `hp`, `maxHp`, `icon`, `conditions: [{ key, name, stacks, turnsLeft }]`. The conditions have the other fields of `/users/me` too, but in battle only turns count. `opponent` is null once its dungeon is gone. Without an `icon`, the monster's icon comes from its name.
- Action: `key`, `name`, `description`, `inventoryItemId`, `disabled`. Moves that aren't possible are left out or `disabled`. Fleeing is the action with key `flee`.
- Monsters only use Unarmed Strike for now (Alice, 2026-12-25).

## Later

Suggestions, not agreed work.

1. **End of a won fight:** loot and xp. `BattleResultModal` may be a start. It also says "Defeat" when the player won but died.
2. **Resume:** nothing sends the player back to an ongoing battle after a restart of the app, until they tap **Battle!** again.
3. **The map after a win:** the defeated monster keeps its marker until the next `GET /v1/home`. In development that doesn't happen on its own (`mapRefreshRate` 0).
4. **PvP:** needs polling or a push for the other player's turn.
5. `models/battle-turn.ts` is unused since this screen. It stays for now because Alice has uncommitted changes in it.
6. **Background variants:** Alice wants to try a few different ones later, maybe following the moon cycle, since some events depend on it (2026-12-25). The background is only CSS: `.scene`, `.mountains` and `.ground` in `battle.page.scss`. To settle first: the server's "Full moon" event is the 13th to the 15th of each calendar month (`Event::FULL_MOON`), not the real moon. A moon drawn from the real phase would often not match the event. The battle API sends no events, but `GET /v1/home` sends the active ones (`events.active`), including "Night time".
