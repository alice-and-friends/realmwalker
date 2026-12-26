import {ChangeDetectionStrategy, ChangeDetectorRef, Component, Input, NgZone, OnChanges, OnDestroy, OnInit} from '@angular/core';
import {ActiveCondition, Hp} from "../../../models/user";
import {VisibleCondition, visibleConditions} from "../../../services/condition-display";
import {HpPrediction, predictHp} from "../../../services/hp-prediction";
import {deathWarning} from "./death-warning";

export interface PlayerStatus {
  hp: Hp
  anchoredAt: number // When this hp counts from (UserService.hpAnchoredAt)
  conditions: ActiveCondition[]
  receivedAt: number // Date.now() when the response with all this arrived
}

// The player's HP and conditions after a battle, counting on in real time, and a warning if they are about to die of it
@Component({
  selector: 'app-player-status',
  templateUrl: './player-status.component.html',
  styleUrls: ['./player-status.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class PlayerStatusComponent implements OnInit, OnChanges, OnDestroy {
  @Input() status!: PlayerStatus;

  hp!: HpPrediction;
  conditions: VisibleCondition[] = [];
  warning: string | null = null;
  announcement = ''; // The warning as it was at first: a screen reader shouldn't read every second of it
  private timer: ReturnType<typeof setInterval> | undefined;

  constructor(private changeDetectorRef: ChangeDetectorRef, private ngZone: NgZone) {}

  ngOnInit() {
    // Outside the zone, so the rest of the app isn't checked every second
    this.ngZone.runOutsideAngular(() => {
      this.timer = setInterval(() => {
        this.update();
        this.changeDetectorRef.detectChanges();
      }, 1_000);
    });
  }

  ngOnChanges() {
    this.update();
  }

  ngOnDestroy() {
    clearInterval(this.timer);
  }

  get percent(): number {
    return this.hp.max > 0 ? Math.min(Math.max(this.hp.current / this.hp.max * 100, 0), 100) : 0;
  }

  byKey(_index: number, condition: VisibleCondition): string {
    return condition.key;
  }

  private update() {
    const {hp, anchoredAt, conditions, receivedAt} = this.status;
    this.hp = predictHp(hp, Date.now() - anchoredAt);
    this.conditions = visibleConditions(conditions, Date.now() - receivedAt);
    this.warning = deathWarning(hp, conditions, Date.now() - receivedAt);
    if (!this.warning) this.announcement = '';
    else this.announcement ||= this.warning;
  }
}
