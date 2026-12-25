# Combat in the client

Status as of 2026-12-25 (branch `wip/battle-screen`). Read together with `realmwalker-api/docs/combat.md`.

## Summary

The client has a turn-based battle screen, `/battle/:id`. It talks to the battle API below, which is built at the same time in `realmwalker-api`. Until that is merged, the screen has only been tested against a mock.

## Old system (removed from the client)

- `DungeonModal` used to call `GET /dungeons/:id/analyze` (odds breakdown: assessment, base chance, modifiers) and `POST /dungeons/:id/battle` (one roll), then showed `BattleResultModal` with xp, loot and death results.
- All of it is commented out in `api.service.ts`, `dungeon-modal.component.ts` and its HTML. `BattleResultModal`, `BattlePrediction` and `BattleResult` still exist but are unused. The backend still serves both endpoints.
- `BattleResultModal` is worth reusing for the end of a turn-based fight (loot, xp, death and lost gear).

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

## API

| Request | Answer |
|---|---|
| `POST /v1/battles` `{ battle: { opponent_type: 'Dungeon', opponent_id } }` | `{ battleId }`, also for an ongoing battle against the same opponent. 409 `already_in_battle` with the `battleId` of an ongoing battle against another opponent. 422 `cannot_start` with `reason`: `player_down`, `opponent_down`, `opponent_defeated` or `opponent_expired` |
| `GET /v1/battles/:id` | `{ battle }` |
| `POST /v1/battles/:id/actions` `{ action_intent: { action_type_key, inventory_item_id }, turn }` | `{ battle, events: [{ text, player: { hp, conditions }, opponent: { hp, conditions } }] }`. 409 `battle_ended` or `stale_turn` with `{ battle }`. 422 `invalid_move`. 404 if it isn't the player's battle |

- `battle`: `id`, `status` (`ongoing`, `completed`, `abandoned`), `endReason` (`won`, `lost`, `fled`, `abandoned` or null), `turn`, `player`, `opponent`, `availableActions`, `log: [{ turn, lines }]`
- Fighter: `id`, `name`, `level`, `hp`, `maxHp`, `icon`, `conditions: [{ key, name, stacks, turnsLeft }]`. The conditions have the other fields of `/users/me` too, but in battle only turns count. `opponent` is null once its dungeon is gone. Without an `icon`, the monster's icon comes from its name.
- Action: `key`, `name`, `description`, `inventoryItemId`, `disabled`. Moves that aren't possible are left out or `disabled`. Fleeing is the action with key `flee`.
- Monsters only use Unarmed Strike for now (Alice, 2026-12-25).

## Later

Suggestions, not agreed work.

1. **End of fight:** loot, xp, death and lost gear. `BattleResultModal` may be a start.
2. **Resume:** nothing sends the player back to an ongoing battle after a restart of the app, until they tap **Battle!** again.
3. **The map after a win:** the defeated monster keeps its marker until the next `GET /v1/home`. In development that doesn't happen on its own (`mapRefreshRate` 0).
4. **PvP:** needs polling or a push for the other player's turn.
5. `models/battle-turn.ts` is unused since this screen. It stays for now because Alice has uncommitted changes in it.
6. **Background variants:** Alice wants to try a few different ones later, maybe following the moon cycle, since some events depend on it (2026-12-25). The background is only CSS: `.scene`, `.mountains` and `.ground` in `battle.page.scss`. To settle first: the server's "Full moon" event is the 13th to the 15th of each calendar month (`Event::FULL_MOON`), not the real moon. A moon drawn from the real phase would often not match the event. The battle API sends no events, but `GET /v1/home` sends the active ones (`events.active`), including "Night time".
