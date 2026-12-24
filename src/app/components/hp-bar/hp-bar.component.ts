import {ChangeDetectionStrategy, ChangeDetectorRef, Component, Input, NgZone, OnChanges, OnDestroy, OnInit} from '@angular/core';
import {Hp} from "../../models/user";
import {formatCountdown, formatDuration, HpPrediction, predictHp} from "../../services/hp-prediction";

// Shows HP and counts regeneration up between server responses. Hidden while the server sends no hp.
// Compact: a slim bar with the numbers in it. Detailed: a bar, the numbers and when the next point comes.
@Component({
  selector: 'app-hp-bar',
  templateUrl: './hp-bar.component.html',
  styleUrls: ['./hp-bar.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HpBarComponent implements OnInit, OnChanges, OnDestroy {
  @Input() hp: Hp | undefined;
  @Input() anchoredAt = 0; // When this hp counts from (UserService.hpAnchoredAt)
  @Input() detailed = false;

  prediction: HpPrediction | undefined;
  regenerationText: string | null = null;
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
    if (!this.prediction || this.prediction.max <= 0) return 0;
    return Math.min(Math.max(this.prediction.current / this.prediction.max * 100, 0), 100);
  }

  private update() {
    this.prediction = this.hp && predictHp(this.hp, Date.now() - this.anchoredAt);
    const {secondsToNext, secondsToFull} = this.prediction ?? {secondsToNext: null, secondsToFull: null};
    this.regenerationText = secondsToNext === null || secondsToFull === null
      ? null
      : `Next HP in ${formatCountdown(secondsToNext)} · full in ${formatDuration(secondsToFull)}`;
  }
}
