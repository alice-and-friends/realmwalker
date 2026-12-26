import { Pipe, PipeTransform, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { interval, Subscription } from 'rxjs';
import { startWith, map, takeWhile } from 'rxjs/operators';
import { intervalToDuration } from 'date-fns';

// Minutes and seconds until a date, then 00:00. Starts again when the date changes; empty without one.
@Pipe({
    name: 'countdown',
    pure: false // Necessary for the countdown updates
    ,
    standalone: false
})
export class CountdownPipe implements PipeTransform, OnDestroy {
  private timerSubscription: Subscription | null = null;
  private endDateMs: number | null = null;
  private lastValue: string = ''; // Store the last computed value

  constructor(private changeDetectorRef: ChangeDetectorRef) {}

  transform(value: Date | string | null | undefined): string {
    const endDateMs = value ? new Date(value).getTime() : null;
    if (!Object.is(endDateMs, this.endDateMs)) {
      this.cleanup();
      this.endDateMs = endDateMs;
      this.lastValue = '';
      if (endDateMs !== null) this.start(endDateMs);
    }
    return this.lastValue;
  }

  ngOnDestroy(): void {
    this.cleanup();
  }

  private start(endDateMs: number) {
    if (isNaN(endDateMs)) {
      console.error('Invalid date provided to countdown pipe');
      this.lastValue = 'Invalid date';
      return;
    }

    this.timerSubscription = interval(1000).pipe(
      startWith(0),
      map(() => {
        const now = Date.now();
        if (endDateMs < now) return '00:00';
        const duration = intervalToDuration({ start: now, end: endDateMs });
        const minutes = String(duration.minutes || 0).padStart(2, '0');
        const seconds = String(duration.seconds || 0).padStart(2, '0');
        return `${minutes}:${seconds}`;
      }),
      takeWhile(time => time !== '00:00', true)
    ).subscribe(time => {
      this.lastValue = time; // Update the stored value
      this.changeDetectorRef.markForCheck(); // Ensure view is updated
    });
  }

  private cleanup() {
    this.timerSubscription?.unsubscribe();
    this.timerSubscription = null;
  }
}
