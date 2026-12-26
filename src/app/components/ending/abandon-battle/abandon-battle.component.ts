import {AfterViewInit, Component, EventEmitter, Input, OnDestroy, OnInit, Output, ViewChild} from '@angular/core';
import {Platform} from "@ionic/angular/lazy";
import {Subscription, timeout} from "rxjs";
import {ActiveBattle} from "../../../models/user";
import {AbandonedBattle, ApiService} from "../../../services/api.service";
import {opponentIcon} from "../../../services/battle-title";
import {EndingComponent} from "../ending.component";

export const ABANDON_TIMEOUT_MS = 30_000; // The server may have to give up on a normal flee first
const BACK_BUTTON_PRIORITY = 105; // Above modals (100), below the death dialog

// Asks whether to leave a battle that may be broken, and leaves it. Knows only what GET /users/me says about the battle,
// and believes that it is over only when the server says so.
@Component({
  selector: 'app-abandon-battle',
  templateUrl: './abandon-battle.component.html',
  styleUrls: ['./abandon-battle.component.scss'],
  standalone: false,
})
export class AbandonBattleComponent implements OnInit, AfterViewInit, OnDestroy {
  @Input({required: true}) battle!: ActiveBattle;
  @Output() keepFighting = new EventEmitter<void>();
  @Output() over = new EventEmitter<AbandonedBattle>();
  @ViewChild(EndingComponent) private ending!: EndingComponent;

  busy = false;
  failed = false;
  icon!: string;
  private request: Subscription | undefined;
  private backButton: Subscription;

  constructor(private api: ApiService, platform: Platform) {
    this.backButton = platform.backButton.subscribeWithPriority(BACK_BUTTON_PRIORITY, () => this.goBack());
  }

  ngOnInit() {
    this.icon = opponentIcon(this.battle);
  }

  ngAfterViewInit() {
    this.ending.focusHeading();
  }

  ngOnDestroy() {
    this.request?.unsubscribe();
    this.backButton.unsubscribe();
  }

  goBack() {
    if (!this.busy) this.keepFighting.emit();
  }

  // Safe to repeat: a battle that is over stays as it ended
  abandon() {
    if (this.busy) return;
    this.busy = true;
    this.failed = false;
    this.request = this.api.abandonBattle(this.battle.id).pipe(timeout(ABANDON_TIMEOUT_MS)).subscribe({
      next: result => result.ended ? this.over.emit(result) : this.fail(),
      error: error => error?.status === 404 ? this.over.emit({ended: true, endReason: null, notFound: true}) : this.fail(),
    });
  }

  private fail() {
    this.busy = false;
    this.failed = true;
  }
}
