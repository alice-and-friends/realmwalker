import {CanDeactivateFn} from "@angular/router";
import {BattlePage} from "./battle.page";

export const leaveBattleGuard: CanDeactivateFn<BattlePage | null> = page => page?.leave() ?? true; // No page while UnfinishedBattleComponent is in its place
