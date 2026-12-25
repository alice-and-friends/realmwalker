import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { IonicModule } from '@ionic/angular';

import { BattlePageRoutingModule } from './battle-routing.module';

import { BattlePage } from './battle.page';
import { BattleLogModalComponent } from './battle-log-modal/battle-log-modal.component';
import { BattleStatsComponent } from './battle-stats/battle-stats.component';

@NgModule({
  imports: [
    CommonModule,
    IonicModule,
    BattlePageRoutingModule
  ],
  declarations: [BattlePage, BattleLogModalComponent, BattleStatsComponent]
})
export class BattlePageModule {}
