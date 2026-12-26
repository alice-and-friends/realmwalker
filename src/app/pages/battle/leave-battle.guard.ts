import {CanDeactivateFn} from "@angular/router";
import {BattlePage} from "./battle.page";

export const leaveBattleGuard: CanDeactivateFn<BattlePage> = page => page.leave();
