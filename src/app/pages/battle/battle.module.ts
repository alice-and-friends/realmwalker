import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { IonicModule } from '@ionic/angular/lazy';

import { BattlePageRoutingModule } from './battle-routing.module';

import { BattlePage } from './battle.page';
import { BattleLogModalComponent } from './battle-log-modal/battle-log-modal.component';
import { PlayerStatusComponent } from './player-status/player-status.component';
import { XpGainedComponent } from './xp-gained/xp-gained.component';
import { EndingModule } from '../../components/ending/ending.module';
import { BattleStatsComponent } from './battle-stats/battle-stats.component';

@NgModule({
  imports: [
    CommonModule,
    IonicModule,
    BattlePageRoutingModule,
    EndingModule
  ],
  declarations: [BattlePage, BattleLogModalComponent, BattleStatsComponent, PlayerStatusComponent, XpGainedComponent]
})
export class BattlePageModule {}
