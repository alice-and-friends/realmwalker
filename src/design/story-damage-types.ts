import {CommonModule} from '@angular/common';
import {AfterViewInit, ChangeDetectorRef, Component, ElementRef, Input, NgModule, OnInit, ViewChild} from '@angular/core';
import {ActivatedRoute} from '@angular/router';
import {IonicModule} from '@ionic/angular/lazy';
import {NEVER} from 'rxjs';
import {ButtonModule} from '../app/components/button/button.module';
import {StoryScreensModule} from '../app/components/button/story-screens';
import {EndingModule} from '../app/components/ending/ending.module';
import {ItemListModule} from '../app/components/item-list/item-list.module';
import {TypedTextModule} from '../app/components/typed-text/typed-text.module';
import {Battle, BattleTurnResult} from '../app/models/battle';
import {TypedText} from '../app/models/typed-text';
import {BattleLootComponent} from '../app/pages/battle/battle-loot/battle-loot.component';
import {BattleStatsComponent} from '../app/pages/battle/battle-stats/battle-stats.component';
import {BattlePage} from '../app/pages/battle/battle.page';
import {XpGainedComponent} from '../app/pages/battle/xp-gained/xp-gained.component';
import {DeathService} from '../app/services/death.service';
import {HpRefreshService} from '../app/services/hp-refresh.service';
import {UserService} from '../app/services/user.service';

// The color of a type as the game's stylesheet has it, so that no story repeats it
@Component({
  selector: 'app-story-color',
  template: '<span class="damage-type" [attr.data-damage-type]="type">●</span> <code>{{code}}</code>',
  standalone: false,
})
export class StoryColorComponent implements AfterViewInit {
  @Input({required: true}) type!: string;
  code = '';

  constructor(private element: ElementRef<HTMLElement>, private changeDetectorRef: ChangeDetectorRef) {}

  ngAfterViewInit() {
    const {color} = getComputedStyle(this.element.nativeElement.querySelector('.damage-type')!);
    this.code = '#' + color.match(/\d+/g)!.slice(0, 3).map(part => Number(part).toString(16).padStart(2, '0')).join('');
    this.changeDetectorRef.detectChanges();
  }
}

// The game's battle screen, standing still: while the player chooses a move, or while a line is told
@Component({
  selector: 'app-story-battle',
  template: '<app-battle class="ion-page"></app-battle>',
  styles: [':host { position: relative; display: block; height: 667px; }'],
  standalone: false,
})
export class StoryBattleComponent implements OnInit {
  @Input({required: true}) battle!: object; // As the API sends it
  @Input() lines: TypedText[] | undefined; // The last one is being told
  @ViewChild(BattlePage, {static: true}) private page!: BattlePage;

  ngOnInit() {
    const battle = new Battle(this.battle);
    const {player, opponent} = battle;
    const result = this.lines && new BattleTurnResult({battle: this.battle, events: this.lines});
    Object.assign(this.page.story, {
      battle, player, opponent, result,
      state: result ? 'telling' : 'choosing',
      eventIndex: (this.lines?.length ?? 1) - 1,
    });
  }
}

@NgModule({
  imports: [CommonModule, IonicModule, StoryScreensModule, ButtonModule, EndingModule, ItemListModule, TypedTextModule],
  declarations: [StoryColorComponent, StoryBattleComponent, BattlePage, BattleStatsComponent, BattleLootComponent, XpGainedComponent],
  exports: [StoryColorComponent, StoryBattleComponent, StoryScreensModule, EndingModule, ItemListModule, TypedTextModule, IonicModule],
  providers: [
    {provide: ActivatedRoute, useValue: {snapshot: {paramMap: new Map([['id', '1']])}}},
    {provide: UserService, useValue: {userUpdates$: NEVER, refresh: () => {}, battle: null}},
    {provide: DeathService, useValue: {hold: () => () => {}}},
    {provide: HpRefreshService, useValue: {start: () => () => {}}},
  ],
})
export class StoryDamageTypesModule {}
