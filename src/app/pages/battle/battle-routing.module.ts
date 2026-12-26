import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { BattlePage } from './battle.page';
import { leaveBattleGuard } from './leave-battle.guard';

const routes: Routes = [
  {
    path: '',
    component: BattlePage,
    canDeactivate: [leaveBattleGuard],
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class BattlePageRoutingModule {}
