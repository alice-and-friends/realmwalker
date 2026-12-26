import {ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, Input, NgZone, OnChanges, OnDestroy, OnInit} from '@angular/core';
import {ActiveCondition, Hp} from "../../models/user";
import {iconsThatFit, VisibleCondition, visibleConditions} from "../../services/condition-display";
import {ConditionDisplay, DEFAULT_CONDITION_DISPLAY} from "../../services/device-settings.service";
import {formatCountdown, formatDuration, HpPrediction, predictHp} from "../../services/hp-prediction";

// Shows HP and counts regeneration up between server responses. Hidden while the server sends no hp.
// Compact, for the map header: a slim bar with the numbers in it, and the active conditions either below it as chips
// or inside it as icons. Detailed: a bar, the numbers and when the next point comes.
@Component({
  selector: 'app-hp-bar',
  templateUrl: './hp-bar.component.html',
  styleUrls: ['./hp-bar.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class HpBarComponent implements OnInit, OnChanges, OnDestroy {
  @Input() hp: Hp | undefined;
  @Input() anchoredAt = 0; // When this hp counts from (UserService.hpAnchoredAt)
  @Input() detailed = false;
  @Input() conditions: ActiveCondition[] | undefined;
  @Input() conditionsReceivedAt = 0; // Date.now() when the response with these conditions arrived
  @Input() paused = false; // In a battle, where conditions don't go by time
  @Input() conditionDisplay: ConditionDisplay = DEFAULT_CONDITION_DISPLAY;

  prediction: HpPrediction | undefined;
  regenerationText: string | null = null;
  visible: VisibleCondition[] = [];
  shownIcons: VisibleCondition[] = [];
  hiddenNames: string[] = []; // Conditions whose icon doesn't fit in the bar
  healingBlocked = false;
  private timer: ReturnType<typeof setInterval> | undefined;

  constructor(private changeDetectorRef: ChangeDetectorRef, private ngZone: NgZone, private element: ElementRef<HTMLElement>) {}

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

  get conditionsInside(): boolean {
    return !this.detailed && this.conditionDisplay === 'inside';
  }

  byKey(_index: number, condition: VisibleCondition): string {
    return condition.key;
  }

  private update() {
    this.updateHp();
    this.updateConditions();
  }

  private updateConditions() {
    this.visible = visibleConditions(this.conditions, Date.now() - this.conditionsReceivedAt, this.paused);
    this.healingBlocked = this.visible.some(condition => condition.blocksRegeneration);
    if (!this.conditionsInside) return;

    const shown = iconsThatFit(this.visible.length, this.element.nativeElement.clientWidth || window.innerWidth);
    this.shownIcons = this.visible.slice(0, shown);
    this.hiddenNames = this.visible.slice(shown).map(condition => condition.name);
  }

  private updateHp() {
    this.prediction = this.hp && predictHp(this.hp, Date.now() - this.anchoredAt);
    const {secondsToNext, secondsToFull} = this.prediction ?? {secondsToNext: null, secondsToFull: null};
    this.regenerationText = secondsToNext === null || secondsToFull === null
      ? null
      : `Next HP in ${formatCountdown(secondsToNext)} · full in ${formatDuration(secondsToFull)}`;
  }
}
