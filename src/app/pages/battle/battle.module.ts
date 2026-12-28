import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { IonicModule } from '@ionic/angular/lazy';

import { BattlePageRoutingModule } from './battle-routing.module';

import { BattlePage } from './battle.page';
import { BattleLogModalComponent } from './battle-log-modal/battle-log-modal.component';
import { BattleLootComponent } from './battle-loot/battle-loot.component';
import { XpGainedComponent } from './xp-gained/xp-gained.component';
import { EndingModule } from '../../components/ending/ending.module';
import { ItemListModule } from '../../components/item-list/item-list.module';
import { TypedTextModule } from '../../components/typed-text/typed-text.module';
import { BattleStatsComponent } from './battle-stats/battle-stats.component';
import {ButtonModule} from "../../components/button/button.module";
import {ModalsModule} from "../../components/modals/modals.module";

@NgModule({
  imports: [
    CommonModule,
    IonicModule,
    ButtonModule,
    ModalsModule,
    BattlePageRoutingModule,
    EndingModule,
    ItemListModule,
    TypedTextModule
  ],
  declarations: [BattlePage, BattleLogModalComponent, BattleStatsComponent, XpGainedComponent, BattleLootComponent]
})
export class BattlePageModule {}
