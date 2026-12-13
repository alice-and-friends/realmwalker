# Combat in the client

Status as of 2026-12-13. Read together with `realmwalker-api/docs/combat.md`.

## Summary

The client has already dropped the old auto-resolved battle and switched to a turn-based battle page. That page was written against the backend's **`turnbased`** branch (March to July 2025, pushed to `origin`). The current backend work is on **`turnbased-take2`** / **`wip/turnbased-combat`**, a fresh restart from `84105a1` that doesn't contain the `turnbased` code. So right now the client and the backend branch in progress don't share a single combat endpoint.

## Old system (removed from the client)

- `DungeonModal` used to call `GET /dungeons/:id/analyze` (odds breakdown: assessment, base chance, modifiers) and `POST /dungeons/:id/battle` (one roll), then showed `BattleResultModal` with xp, loot and death results.
- All of it is commented out in `api.service.ts`, `dungeon-modal.component.ts` and its HTML. `BattleResultModal`, `BattlePrediction` and `BattleResult` still exist but are unused. The backend still serves both endpoints.
- `BattleResultModal` is worth reusing for the end of a turn-based fight (loot, xp, death and lost gear).

## New system (in progress)

Flow today:
1. `DungeonModal.battle()` calls `POST /v1/battles` with `{ battle: { opponent_type: 'Dungeon', opponent_id } }`, expects `{ battleId }`, closes the modal and navigates to `/battle/:battleId`.
2. `BattlePage` loads `GET /v1/battles/:id` into a `Battle` model and renders:
   - player and opponent cards with HP, max HP and condition chips (`name`, `stacks`)
   - a combat log from `battle.turns[].message`
   - when `yourTurn`: a radio list of `availableActions` (`id`, `label`, `damageTypes`) and a Submit button
   - `nextStep === 'waiting'`: a spinner; `nextStep === 'concluded'`: a "Battle concluded" card with a dead "View Results" button
   - a raw `{{ battle | json }}` dump at the bottom (debug)
3. Submit calls `POST /v1/battles/:id/submit_action` with `{ player_action: { id } }` and expects a `Battle` back. Target and item are commented out.

Uncommitted changes (on top of `b28dfde` "Test ui for turn based combat") moved from a `PATCH /battles/:id/turn/:turnId` design with `BattleTurn` statuses to this `submit_action` design, and added HP, max HP and conditions to `BattleParticipant`. There's no polling or push, so in PvP the "waiting" state would never update without the reload button. Damage type icons exist in `src/assets/icon/` (last commit).

## How it lines up with the backend

| Client expects | `turnbased` branch (2025, on origin) | `wip/turnbased-combat` (current) |
|---|---|---|
| `POST /battles` creates or resumes a battle | Yes: `BattlesController#create`, returns `{ battle_id }` | **No.** No battles routes at all |
| `GET /battles/:id` with `player`, `opponent`, `yourTurn`, `nextStep`, `availableActions`, `turns` | Yes: `BattleSerializer` (but `turns` is commented out, and participants have no `conditions`) | No |
| `POST /battles/:id/submit_action` with `player_action.id` | Controller method exists, but the route is commented out and the method references an undefined `action` | No. The equivalent is `POST /actions` with `action_intent: { action_type_key, target_type, target_id, inventory_item_id, battle_id }`, which returns only `{ success: true }` |
| Available action shape `{ id, label, damageTypes }` | `ActionRegistry` entries (Ruby, code-defined) | `GET /actions` returns `ActionType` records (`key`, `name`, `effect_schemas`) for everyone |
| Condition `{ name, stacks }` | Not sent | Only a `conditions` column; no format yet |

Note for the API docs: `realmwalker-api/docs/combat.md` says nothing creates a `Battle`. That is true on `wip/turnbased-combat`, but `main` and `turnbased` already have `BattlesController#create` and `#show` with find-or-create, "abandon stale or other ongoing battles", and `locked_transaction`. That code could be ported instead of rewritten.

## What the client needs once the backend settles

These are suggestions, not agreed work.

1. **Pick one contract.** The simplest fit for the existing page: keep `POST /battles` and `GET /battles/:id` (port from `turnbased`), and submit turns either as `POST /actions` with `battle_id`, or as `POST /battles/:id/actions` wrapping the same `action_intent`. Have the response return the updated battle plus the new action results so the page can animate them.
2. **Model the action list from `ActionType`**: `key`, `name`, needs-target, needs-item, damage types. Map `selectedActionId` to `action_type_key`.
3. **Target and item pickers.** Needed for `specify` targets and for potions (`inventory_item_id`). Today only the action is sent.
4. **Combat log from action results.** Replace `turns[].message` with a typed `ActionRecord` (actor, target, `effect_resolutions`, `logs`, `sequence`), as the TODO in `battle.ts` already suggests.
5. **Monster turn feedback.** If the server resolves the monster's turn in the same request, show both turns in order.
6. **End of fight.** Wire "View Results" to `BattleResultModal` or a new results screen (xp, loot, death and lost gear), and handle `abandoned`.
7. **PvP and waiting.** Polling `GET /battles/:id` while `nextStep === 'waiting'` is enough to start. Later, an Action Cable subscription keyed on battle id and action `sequence`.
8. **Resume.** Nothing sends the player back to an ongoing battle after an app restart. `POST /battles` find-or-create covers it if the dungeon modal is reopened, but `/home` could also check for an ongoing battle.
9. **Clean up** the debug JSON dump and the `battle#id` title before any playtest build.
