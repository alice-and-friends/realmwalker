import {fakeAsync, tick} from "@angular/core/testing";
import {CountdownPipe} from "./countdown.pipe";

describe('CountdownPipe', () => {
  let pipe: CountdownPipe;
  const inSeconds = (seconds: number) => new Date(Date.now() + seconds * 1_000);

  beforeEach(() => pipe = new CountdownPipe({markForCheck: () => {}} as any));
  afterEach(() => pipe.ngOnDestroy());

  it('counts down to 00:00 and stays there', fakeAsync(() => {
    const end = inSeconds(62);
    expect(pipe.transform(end)).toBe('01:02');
    tick(3_000);
    expect(pipe.transform(new Date(end))).toBe('00:59'); // Another object for the same time, as after a refresh
    tick(120_000);
    expect(pipe.transform(end)).toBe('00:00');
  })); // fakeAsync fails if a timer is left

  it('follows a date that changes, also after the old one has passed', fakeAsync(() => {
    pipe.transform(inSeconds(5));
    tick(1_000);
    expect(pipe.transform(inSeconds(600))).toBe('10:00');
    tick(10_000);
    expect(pipe.transform(inSeconds(3))).toBe('00:03');
    tick(5_000);
    expect(pipe.transform(inSeconds(30))).toBe('00:30');
    pipe.ngOnDestroy();
  }));

  it('stops when there is no date any more', fakeAsync(() => {
    pipe.transform(inSeconds(60));
    expect(pipe.transform(undefined)).toBe('');
  }));

  it('reports an invalid date once', () => {
    const error = spyOn(console, 'error');
    expect(pipe.transform('soon')).toBe('Invalid date');
    expect(pipe.transform('soon')).toBe('Invalid date');
    expect(error).toHaveBeenCalledTimes(1);
  });
});
