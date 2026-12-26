import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { UserService } from './services/user.service';

// The way to the map leads back into an unfinished battle. BattlePage itself doesn't let the player leave one
// (leaveBattleGuard). This is for the other ways, such as a start of the app. Until the server has said who the player is,
// it lets them pass, and UnfinishedBattleComponent takes the place of the page afterwards.
export const battleGuard = () => {
  const battle = inject(UserService).battle;
  return battle ? inject(Router).createUrlTree(['/battle', battle.id]) : true;
};
