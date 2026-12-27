import {CommonModule} from '@angular/common';
import {ApplicationRef, Component, createComponent, HostBinding, Input, NgModule, OnInit, Type, ViewContainerRef} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {Router} from '@angular/router';
import {AuthService} from '@auth0/auth0-angular';
import {IonicModule} from '@ionic/angular/lazy';
import {NEVER, of} from 'rxjs';
import {CountdownPipe} from '../../countdown.pipe';
import {DirectivesModule} from '../../directives/directives.module';
import {Dungeon} from '../../models/dungeon';
import {Inventory} from '../../models/inventory';
import {Npc} from '../../models/npc';
import {Renewable} from '../../models/renewable';
import {CharacterModalComponent} from '../../pages/home/character-modal/character-modal.component';
import {BattleSiteModalComponent} from '../../pages/home/location-modal/battle-site-modal/battle-site-modal.component';
import {DungeonModalComponent} from '../../pages/home/location-modal/dungeon-modal/dungeon-modal.component';
import {NpcModalComponent} from '../../pages/home/location-modal/npc-modal/npc-modal.component';
import {RenewableModalComponent} from '../../pages/home/location-modal/renewable-modal/renewable-modal.component';
import {MainMenuPage} from '../../pages/main-menu/main-menu-page.component';
import {ObfuscateEmailPipe} from '../../obfuscate-email.pipe';
import {AnalyticsService} from '../../services/analytics.service';
import {ApiService} from '../../services/api.service';
import {LocationService} from '../../services/location.service';
import {ModalService} from '../../services/modal.service';
import {NotificationService} from '../../services/notification.service';
import {SoundService} from '../../services/sound.service';
import {UserService} from '../../services/user.service';
import {HpBarComponent} from '../hp-bar/hp-bar.component';
import {ButtonComponent} from './button.component';
import {ButtonModule} from './button.module';
import {AbandonBattleComponent} from '../ending/abandon-battle/abandon-battle.component';
import {EndingModule} from '../ending/ending.module';
import {ItemListModule} from '../item-list/item-list.module';
import {ItemSheetComponent} from '../item-sheet/item-sheet.component';
import {ModalHeaderComponent} from '../modal-header/modal-header.component';
import {SplitStackComponent} from '../split-stack/split-stack.component';
import {UnfinishedBattleComponent} from '../unfinished-battle/unfinished-battle.component';

// The game's own screens for the stories, so that they always show what the game does. Local sample data, no API.

const sword = {
  id: 'sword-1', itemId: 'shortsword', itemType: 'weapon', name: 'Shortsword', icon: 'gladius', rarity: 'common',
  equipable: true, equipped: true, attack: 8, defense: 0, bonuses: [],
};
const blade = {...sword, id: 'blade-1', itemId: 'sun-blade', name: 'Sun Blade', icon: 'sun-blade', rarity: 'legendary', equipped: false, attack: 14};
const emeralds = {
  id: 'emeralds-1', itemId: 'small-emerald', itemType: 'valuable', name: 'Small Emerald', icon: 'topaz', rarity: 'rare',
  equipable: false, equipped: false, stackable: true, quantity: 7, attack: 0, defense: 0, bonuses: [], value: 400,
};
const inventory = () => new Inventory({id: '1', gold: 1240, items: [sword, blade, emeralds, {...emeralds, id: 'emeralds-2', quantity: 3}]});
const place = {id: '1', name: 'Flower Forest', coordinates: {latitude: 0, longitude: 0}};
const monster = {name: 'Scorpion', icon: 'scorpion', level: 7, classification: 'beast',
  description: 'Dangerous arachnids with a deadly sting in their tails, lurking in sandy and rocky terrains, waiting for unsuspecting prey.',
};

const api = {
  getDungeon: (id: string) => of(new Dungeon({
    ...place, type: 'Dungeon', status: id === 'site' ? 'defeated' : 'active', monster, searchable: false, alreadySearched: true,
  }, 0)),
  getRenewable: () => of(new Renewable({...place, type: 'Renewable', renewableType: 'flower_forest', inventory: {items: [emeralds]}}, 0)),
  getNpc: () => of(Object.assign(new Npc({
    ...place, type: 'Npc', name: 'Bram', species: 'human', role: 'shopkeeper', shopType: 'equipment', portrait: 'alchemist',
    buyOffers: [{...emeralds, type: 'valuable', buyOffer: 50}], sellOffers: [{...sword, type: 'weapon', sellOffer: 120}],
  }, 0), {greeting: 'Welcome! What can I help you find?'})), // Or it is another one each time
  getInventory: () => of(inventory()),
  startBattle: () => NEVER, // Stays busy
  abandonBattle: () => NEVER,
};

const user = {
  name: 'Player', preferences: {itemFrames: 'None'}, conditions: [],
  hp: {current: 68, max: 100, regenPerHour: 0, progress: 0, nextChangeInSeconds: null},
  xpLevelReport: {level: 4, xp: 1200, nextLevelProgress: 40, toNextLevel: 800},
};

const visitor = {isAuthenticated$: of(false), user$: of(undefined)};
const player = {isAuthenticated$: of(true), user$: of({email: 'player@example.com'})};

const battle = {id: '1', opponentType: 'dungeon', opponentName: 'Scorpion', opponentIcon: 'scorpion'};

interface Screen {
  component: Type<unknown>;
  height: number; // Enough to see the buttons
  props?: object; // As componentProps of a modal
  ready?: (screen: any) => void; // What the player does once it shows
  box?: boolean; // Not a page: as tall as its content
}

const screens: Record<string, Screen> = {
  dungeon: {component: DungeonModalComponent, height: 430, props: {locationId: 'monster', refreshMap: () => {}}},
  busyDungeon: {
    component: DungeonModalComponent, height: 430, props: {locationId: 'monster', refreshMap: () => {}},
    ready: (screen: DungeonModalComponent) => screen.battle(),
  },
  site: {component: BattleSiteModalComponent, height: 260, props: {locationId: 'site', refreshMap: () => {}}},
  renewable: {component: RenewableModalComponent, height: 400, props: {locationId: 'renewable'}},
  login: {component: MainMenuPage, height: 667, props: {auth: visitor, userService: {loggedIn: false}, location: {permissionsOK: false, tracking: false}}},
  loggedIn: {component: MainMenuPage, height: 667, props: {auth: player, userService: {loggedIn: true}, location: {permissionsOK: true, tracking: true}}},
  unfinished: {component: UnfinishedBattleComponent, height: 667},
  abandon: {component: AbandonBattleComponent, height: 667, props: {battle}},
  busyAbandon: {component: AbandonBattleComponent, height: 667, props: {battle}, ready: (screen: AbandonBattleComponent) => screen.abandon()},
  buy: {component: NpcModalComponent, height: 330, props: {locationId: 'npc'}},
  sell: {component: NpcModalComponent, height: 450, props: {locationId: 'npc', tradingMode: 'sell'}},
  character: {component: CharacterModalComponent, height: 700},
  sheet: {component: ItemSheetComponent, height: 0, box: true, props: {item: inventory().items[1], worn: [inventory().items[0]]}},
  busySheet: {
    component: ItemSheetComponent, height: 0, box: true, props: {item: inventory().items[1], worn: [inventory().items[0]], busy: true},
  },
  split: {component: SplitStackComponent, height: 0, box: true, props: {item: inventory().items[2]}},
};

export type StoryScreen = keyof typeof screens;

// The new buttons of a screen, by what today's say: their label, or the name of a lone icon, or '' for a lone spinner
// Not by their aria-label: Ionic takes it off once they show
export type NewButtons = Record<string, Partial<Pick<ButtonComponent, 'kind' | 'size' | 'busy' | 'busyLabel' | 'seeThrough'>> & {label?: string; name?: string}>;

// One screen, or what is put inside, as wide as on an Android phone. Ionic draws what is inside an element with a mode attribute in that mode.
// The colors are those of a dark phone (theme/variables.scss), which the computer may not be.
@Component({
  selector: 'app-story-screen',
  host: {mode: 'md'},
  template: '<ng-content></ng-content>',
  styles: [`
    :host {
      --ion-color-dark: #f4f5f8;
      --ion-color-dark-contrast: #000;
      --ion-color-medium: #989aa2;
      --ion-color-medium-contrast: #000;
      --ion-color-light: #222428;
      --ion-color-light-contrast: #fff;
      --ion-text-color: #fff;
      --ion-text-color-rgb: 255, 255, 255;
      --ion-background-color: #121212;
      --ion-toolbar-background: #1f1f1f;
      --ion-item-background: #1e1e1e;
      --ion-font-family: Roboto, "Helvetica Neue", sans-serif;

      position: relative;
      display: block;
      box-sizing: border-box;
      width: 375px;
      overflow: hidden;
      background: var(--ion-background-color);
      color: var(--ion-text-color);
      font-family: var(--ion-font-family);
    }

    /* Or the story doesn't scroll while the mouse is over a screen */
    :host ::ng-deep ion-content::part(scroll) {
      overscroll-behavior: auto;
    }

    /* As ion-modal.split-stack-modal in global.scss */
    :host([data-screen=split]) {
      box-sizing: content-box;
      width: 360px;
      border: 1px solid #6b5a43;
      border-radius: 8px;
    }

    /* What the screens' own styles have to become with the new buttons */
    :host(.new[data-screen=split]) { --margin: 0; }
    :host(.new) ::ng-deep .answers app-button { flex: 1; }
    :host(.new[data-screen=site]) ::ng-deep ion-footer { padding: 6px 10px 16px; }
    :host(.new) ::ng-deep .controls app-button { --margin: 14px 0; }
    :host(.new) ::ng-deep app-ending .footer { padding-left: 10px; padding-right: 10px; }
  `],
  standalone: false,
})
export class StoryScreenComponent implements OnInit {
  @Input() @HostBinding('attr.data-screen') screen?: StoryScreen;

  @Input() newButtons?: NewButtons; // Those not named stay as they are today

  constructor(private container: ViewContainerRef, private app: ApplicationRef) {}

  @HostBinding('class.new') get isNew() {
    return !!this.newButtons;
  }

  @HostBinding('style.height.px') get height() {
    return (this.screen && screens[this.screen].height) || null;
  }

  ngOnInit() {
    if (!this.screen) return;
    const {component, props, ready, box} = screens[this.screen];
    const made = this.container.createComponent(component);
    Object.assign(made.instance as object, props);
    if (!box) made.location.nativeElement.classList.add('ion-page');
    // Angular puts it after this element. It belongs inside
    this.container.element.nativeElement.append(made.location.nativeElement);
    setTimeout(() => {
      ready?.(made.instance);
      setTimeout(() => this.replaceButtons(made.location.nativeElement)); // Once it shows
    });
  }

  private replaceButtons(screen: HTMLElement) {
    if (!this.newButtons) return;
    const missing = new Set(Object.keys(this.newButtons));
    screen.querySelectorAll<HTMLButtonElement>('ion-button, button').forEach(old => {
      const says = old.textContent?.trim() || old.querySelector('ion-icon')?.getAttribute('name') || '';
      const look = this.newButtons?.[says];
      if (!look) return;
      missing.delete(says);
      const {label, name, ...inputs} = look;
      const made = createComponent(ButtonComponent, {
        environmentInjector: this.app.injector,
        projectableNodes: [label ? [document.createTextNode(label)] : Array.from(old.childNodes)],
      });
      Object.entries({disabled: old.disabled, 'aria-label': name, ...inputs}).forEach(([input, value]) => made.setInput(input, value));
      this.app.attachView(made.hostView);
      old.replaceWith(made.location.nativeElement);
    });
    if (missing.size) console.error(`No such button on the screen "${this.screen}":`, [...missing]);
  }
}

@NgModule({
  imports: [CommonModule, FormsModule, IonicModule, DirectivesModule, ItemListModule, ButtonModule, EndingModule],
  declarations: [
    StoryScreenComponent, DungeonModalComponent, BattleSiteModalComponent, RenewableModalComponent, NpcModalComponent,
    CharacterModalComponent, ModalHeaderComponent, HpBarComponent, CountdownPipe, MainMenuPage, ObfuscateEmailPipe, UnfinishedBattleComponent,
  ],
  exports: [StoryScreenComponent],
  providers: [
    {provide: ApiService, useValue: api},
    {provide: UserService, useValue: {activeUser: user, refresh: () => {}, unfinishedBattle: battle, hpAnchoredAt: Date.now(), activeUserReceivedAt: Date.now()}},
    {provide: ModalService, useValue: {dismiss: () => {}}},
    {provide: NotificationService, useValue: {presentToast: () => {}}},
    {provide: SoundService, useValue: {playSound: () => {}}},
    {provide: AuthService, useValue: visitor},
    {provide: LocationService, useValue: {}},
    {provide: AnalyticsService, useValue: {}},
    {provide: Router, useValue: {}},
  ],
})
export class StoryScreensModule {}
