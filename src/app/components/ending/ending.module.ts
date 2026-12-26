import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {IonicModule} from '@ionic/angular/lazy';
import {BattleBackgroundComponent} from "./battle-background/battle-background.component";
import {DeathLossesComponent} from "./death-losses/death-losses.component";
import {DeathModalComponent} from "./death-modal/death-modal.component";
import {EndingComponent} from "./ending.component";

@NgModule({
  imports: [CommonModule, IonicModule],
  declarations: [BattleBackgroundComponent, DeathLossesComponent, DeathModalComponent, EndingComponent],
  exports: [BattleBackgroundComponent, DeathLossesComponent, EndingComponent],
})
export class EndingModule {}
