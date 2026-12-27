import {ChangeDetectorRef, Component, OnDestroy, ViewChild} from '@angular/core';
import {ActivatedRoute, Router} from "@angular/router";
import {Subscription} from "rxjs";
import {AbandonBattleComponent} from "../../components/ending/abandon-battle/abandon-battle.component";
import {EndingComponent, EndingKind} from "../../components/ending/ending.component";
import {Battle} from "../../models/battle";
import {BattleParticipant} from "../../models/battle-participant";
import {PlayerAction} from "../../models/player-action";
import {ActiveBattle} from "../../models/user";
import {AbandonedBattle} from "../../services/api.service";
import {PlayerStatus} from "../../components/ending/player-status/player-status.component";
import {DeathService} from "../../services/death.service";
import {HpRefreshService} from "../../services/hp-refresh.service";
import {ModalService} from "../../services/modal.service";
import {UserService} from "../../services/user.service";
import {BattleLogModalComponent} from "./battle-log-modal/battle-log-modal.component";
import {BattleStory} from "./battle-story";

// Until this long after a battle, the player's HP and conditions of now still belong on its ending
export const RECENT_MS = 5 * 60 * 1_000;
// How long a defeat waits for the server, and so for the death dialog, before it offers the way to the map
export const DEATH_ANSWER_MS = 5_000;
// With more rows of loot than this the quote makes way
export const ROWS_WITH_QUOTE = 4;

@Component({
  selector: 'app-battle',
  templateUrl: './battle.page.html',
  styleUrls: ['./battle.page.scss'],
  providers: [BattleStory],
  standalone: false,
})
export class BattlePage implements OnDestroy {
  private logModal: HTMLIonModalElement | undefined;
  private openingLog = false;
  abandoning: ActiveBattle | null = null; // Asking about it, over a battle without an answer
  @ViewChild(AbandonBattleComponent) private abandonDialog?: AbandonBattleComponent;
  private releaseDeathDialog: (() => void) | undefined;

  // For the ending
  status: PlayerStatus | undefined;
  private hadCondition = false; // Stays true once the condition is over, so nothing jumps
  // What the server says about the player since the battle ended. Stays dead: respawning leaves this page.
  private player: 'asking' | 'alive' | 'dead' | 'unknown' = 'asking';
  private following: Subscription | undefined;
  private battleUpdates: Subscription;

  constructor(
    public story: BattleStory,
    private router: Router,
    private route: ActivatedRoute,
    private modalService: ModalService,
    private userService: UserService,
    private deathService: DeathService,
    private hpRefresh: HpRefreshService,
    private changeDetectorRef: ChangeDetectorRef,
  ) {
    this.story.requested.subscribe(() => this.releaseDeathDialog ??= this.deathService.hold());
    this.story.failed.subscribe(() => this.allowDeathDialog());
    this.story.loaded.subscribe(battle => this.trackBattle(battle));
    this.story.decided.subscribe(() => {
      this.userService.battleEnded(this.battleId);
      this.followPlayer();
    });
    this.story.ended.subscribe(() => this.onEnded());
    this.battleUpdates = this.userService.userUpdates$.subscribe(update => {
      // Ended in another tab, for example
      if (update === 'received' && this.story.isOpen && this.userService.battle?.id !== this.battleId) this.story.reload();
    });
  }

  @ViewChild(EndingComponent) set ending(ending: EndingComponent | undefined) {
    ending?.focusHeading();
  }

  // Ionic can keep a page alive after leaving it, so the battle runs only while the page is in front
  ionViewWillEnter() {
    this.story.open(this.route.snapshot.paramMap.get('id')!);
  }

  ionViewWillLeave() {
    if (!this.endingKind) this.story.close(); // The ending stays while the page slides away
    this.stopFollowing();
    this.allowDeathDialog();
    if (this.logModal) void this.modalService.dismiss();
    this.userService.refresh(); // The map shows HP and conditions
  }

  ionViewDidLeave() {
    this.story.close();
    if (!this.abandoning) return;
    this.abandoning = null;
    this.changeDetectorRef.detectChanges(); // Ionic stops that for hidden pages, and the question listens to the back button
  }

  ngOnDestroy() {
    this.battleUpdates.unsubscribe();
    this.story.close();
    this.stopFollowing();
    this.allowDeathDialog();
  }

  private get battleId(): number {
    return Number(this.route.snapshot.paramMap.get('id'));
  }

  // Whether the player may go to another page: not during the battle. Going back closes the log, or the question whether to
  // abandon the battle, if it is open.
  leave(): boolean {
    if (this.userService.battle?.id !== this.battleId) return true;
    if (this.logModal) {
      void this.modalService.dismiss();
    } else if (this.abandoning) {
      this.abandonDialog?.goBack();
    } else {
      this.userService.refresh({joinInFlight: true}); // In case it is over, which this page doesn't know yet
    }
    return false;
  }

  // For the ways to the map (battleGuard)
  private trackBattle({id, ended, opponent}: Battle) {
    if (ended) return this.userService.battleEnded(id);
    this.userService.battleStarted({
      id,
      opponentType: 'dungeon',
      opponentId: opponent?.id ?? '',
      opponentName: opponent?.name ?? null,
      opponentIcon: opponent?.icon,
    });
  }

  // How the battle ended, once that has been told. A defeat looks like the death dialog that is about to cover it, unless
  // it is from before the player respawned.
  get endingKind(): EndingKind | null {
    const {state, battle} = this.story;
    if (state !== 'ended') return null;
    if (!battle) return 'unavailable';

    switch (battle.endReason) {
      case 'won':
      case 'fled': return battle.endReason;
      case 'lost': return this.stillDead ? 'died' : 'lost';
      default: return 'over';
    }
  }

  // Of this battle, and not of something later
  private get stillDead(): boolean {
    if (this.story.endedHere) return this.player !== 'alive';
    const diedAt = this.story.battle?.death?.diedAt;
    return this.player === 'dead' && !!diedAt && diedAt === this.userService.activeUser?.death?.diedAt;
  }

  // Makes room for the loot: with a condition, whose warning needs it too, or with much of it
  get endingSize(): EndingComponent['size'] {
    const loot = this.endingKind === 'won' ? this.story.battle?.rewards?.loot : undefined;
    if (!loot) return 'large';
    if (loot.empty) return 'medium';
    return this.hadCondition || loot.items.length + (loot.gold ? 1 : 0) > ROWS_WITH_QUOTE ? 'small' : 'medium';
  }

  get monsterName(): string {
    return this.story.battle?.opponent?.name.toLowerCase() ?? 'monster';
  }

  // Not for a dead player, who gets the death dialog. Without an answer about that, the map shows the dialog later.
  get canGoOn(): boolean {
    return this.endingKind !== 'died' || this.player === 'unknown';
  }

  async openLog() {
    if (this.openingLog || this.logModal) return;
    this.openingLog = true;
    this.story.setLogOpen(true);
    try {
      const modal = await this.modalService.new({
        component: BattleLogModalComponent,
        cssClass: 'fullscreen-modal',
        componentProps: {log: this.story.log},
      });
      if (!this.story.isOpen) { // Left in the meantime
        await this.modalService.dismiss(); // Off the list of modals. Never presented, so it needs removing too.
        modal.remove();
        return;
      }
      this.logModal = modal;
      await modal.present();
      await modal.onDidDismiss();
    } finally {
      this.logModal = undefined;
      this.openingLog = false;
      this.story.setLogOpen(false);
    }
  }

  // For a battle that the server says the player is in
  get canAbandon(): boolean {
    return this.userService.battle?.id === this.battleId;
  }

  abandon(event: Event) {
    event.stopPropagation(); // The box behind it takes taps too
    if (this.story.state === 'failed' && this.canAbandon) this.abandoning = this.userService.battle;
  }

  onAbandoned({endReason, notFound}: AbandonedBattle) {
    this.userService.battleEnded(this.battleId, notFound);
    if (endReason === 'won' || endReason === 'lost') { // Before the player abandoned it. The page tells how.
      this.abandoning = null;
      this.story.open(String(this.battleId));
    } else {
      void this.router.navigate(['/home']); // Refreshes the player on its way out
    }
  }

  goToMap() {
    if (this.story.tapsBlocked) return; // Meant for the story, which has just ended
    void this.router.navigate(['/home']);
  }

  // The death dialog waits while the story tells how the player died
  private onEnded() {
    if (!this.story.battle) this.userService.battleEnded(this.battleId, this.story.notFound); // Can't be opened
    if (!this.following) this.followPlayer();
    const timer = setTimeout(() => {
      if (this.player === 'asking') this.player = 'unknown'; // An answer can still come
    }, DEATH_ANSWER_MS);
    this.following!.add(() => clearTimeout(timer));
    this.updateEnding();
    this.allowDeathDialog();
  }

  // Conditions go on in real time as soon as the last turn has been played, and can kill the player. Asks the server
  // about a death too, because this can be an old battle, and the player may have respawned since.
  private followPlayer() {
    this.stopFollowing();
    this.player = this.userService.activeUser?.dead ? 'dead' : 'asking';
    this.hadCondition = false;
    this.following = this.userService.userUpdates$.subscribe(update => {
      if (update === 'received' && this.player !== 'dead') {
        this.player = this.userService.activeUser?.dead ? 'dead' : 'alive';
      } else if (this.player === 'asking') {
        this.player = 'unknown';
      }
      this.updateEnding();
    });
    this.userService.refresh();
    this.following.add(this.hpRefresh.start());
  }

  private stopFollowing() {
    this.following?.unsubscribe();
    this.following = undefined;
  }

  private updateEnding() {
    const {battle, endedHere, state} = this.story;
    if (state !== 'ended' || !battle) return;

    const user = this.player === 'alive' || this.player === 'dead' ? this.userService.activeUser : undefined;
    if (user?.hp && (endedHere || isRecent(battle.endedAt))) {
      this.status = {
        hp: user.hp,
        anchoredAt: this.userService.hpAnchoredAt,
        conditions: user.conditions ?? [],
        receivedAt: this.userService.activeUserReceivedAt,
      };
    } else {
      this.status = endedHere ? statusAtTheEnd(battle.player) : undefined;
    }
    this.hadCondition ||= !!this.status?.conditions.length;
  }

  private allowDeathDialog() {
    this.releaseDeathDialog?.();
    this.releaseDeathDialog = undefined;
  }

  byLine(_index: number, line: {index: number}): number {
    return line.index;
  }

  // Several potions share a key
  byAction(_index: number, action: PlayerAction): string {
    return `${action.key} ${action.inventoryItemId}`;
  }
}

function isRecent(endedAt: string | null): boolean {
  return !!endedAt && Date.now() - Date.parse(endedAt) < RECENT_MS;
}

// Until the server has answered. The battle knows no times, so nothing counts.
function statusAtTheEnd({hp, maxHp, conditions}: BattleParticipant): PlayerStatus {
  return {
    hp: {current: hp, max: maxHp, regenPerHour: 0, progress: 0, nextChangeInSeconds: null},
    anchoredAt: 0,
    conditions: conditions.map(({key, name, damageType, stacks}) => (
      {key, name, damageType, stacks, harmful: true, expiresInSeconds: null, blocksRegeneration: false}
    )),
    receivedAt: 0,
  };
}
