import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {IonicModule} from '@ionic/angular/lazy';
import {BattleBackgroundComponent} from "./battle-background/battle-background.component";
import {AbandonBattleComponent} from "./abandon-battle/abandon-battle.component";
import {DeathLossesComponent} from "./death-losses/death-losses.component";
import {DeathModalComponent} from "./death-modal/death-modal.component";
import {EndingComponent} from "./ending.component";
import {ButtonModule} from "../button/button.module";
import {TypedTextModule} from "../typed-text/typed-text.module";
import {PlayerStatusComponent} from "./player-status/player-status.component";

@NgModule({
  imports: [CommonModule, IonicModule, ButtonModule, TypedTextModule],
  declarations: [AbandonBattleComponent, BattleBackgroundComponent, DeathLossesComponent, DeathModalComponent, EndingComponent, PlayerStatusComponent],
  exports: [AbandonBattleComponent, BattleBackgroundComponent, DeathLossesComponent, EndingComponent, PlayerStatusComponent],
})
export class EndingModule {}
