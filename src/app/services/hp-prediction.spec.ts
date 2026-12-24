import {Hp} from "../models/user";
import {formatCountdown, formatDuration, hpAnchor, nextRefreshDelay, predictHp} from "./hp-prediction";

const SECOND = 1_000;

function hp(values: Partial<Hp> = {}): Hp {
  return {current: 50, max: 100, regenPerHour: 600, progress: 0, nextChangeInSeconds: null, ...values};
}

describe('hp prediction', () => {
  // The rate is a balancing placeholder on the server, so the maths must hold for slow and fast ones
  [12.5, 600].forEach(regenPerHour => {
    describe(`at ${regenPerHour} HP per hour`, () => {
      const pointMs = 3600 / regenPerHour * SECOND;

      it('gains a point exactly when it is due', () => {
        expect(predictHp(hp({regenPerHour}), pointMs - 10).current).toBe(50);
        expect(predictHp(hp({regenPerHour}), pointMs).current).toBe(51);
        expect(predictHp(hp({regenPerHour}), 7.5 * pointMs).current).toBe(57);
      });

      it('counts progress the server already had', () => {
        const start = hp({regenPerHour, progress: 0.75});
        expect(predictHp(start, 0).secondsToNext).toBeCloseTo(pointMs / SECOND / 4, 5);
        expect(predictHp(start, pointMs / 4).current).toBe(51);
      });

      it('counts down to the next point and to full', () => {
        const prediction = predictHp(hp({regenPerHour}), 2.25 * pointMs);
        expect(prediction.secondsToNext).toBeCloseTo(0.75 * pointMs / SECOND, 5);
        expect(prediction.secondsToFull).toBeCloseTo(47.75 * pointMs / SECOND, 5);
      });

      it('stops at max', () => {
        const full = {current: 100, max: 100, secondsToNext: null, secondsToFull: null};
        expect(predictHp(hp({regenPerHour}), 50 * pointMs)).toEqual(full);
        expect(predictHp(hp({regenPerHour}), 5000 * pointMs)).toEqual(full);
      });
    });
  });

  it('stands still without regeneration, whatever the progress', () => {
    expect(predictHp(hp({regenPerHour: 0, progress: 0.9}), 3600 * SECOND))
      .toEqual({current: 50, max: 100, secondsToNext: null, secondsToFull: null});
  });

  it('never predicts condition damage', () => {
    expect(predictHp(hp({nextChangeInSeconds: 4}), 12 * SECOND).current).toBe(52);
  });

  it('does not go back in time if the clock does', () => {
    expect(predictHp(hp(), -60 * SECOND).current).toBe(50);
  });

  describe('hpAnchor', () => {
    const previous = {hp: hp(), anchoredAt: 0}; // 1 HP per 6 s, so 52 at 12 s

    it('is the time of arrival for a first response', () => {
      expect(hpAnchor(undefined, hp(), 5_000)).toBe(5_000);
    });

    it('does not step back when a slower response is slightly behind', () => {
      // Arrives at 12.1 s, settled 400 ms of latency difference earlier (11.7 s): 51 and most of a point
      const next = hp({current: 51, progress: 0.95});
      const anchor = hpAnchor(previous, next, 12_100);
      expect(predictHp(next, 0).current).toBe(51);
      expect(predictHp(next, 12_100 - anchor).current).toBe(52);
      expect(12_100 - anchor).toBeCloseTo(400, 5);
    });

    it('does not step back from a full bar either', () => {
      const next = hp({current: 99, progress: 0.95});
      const anchor = hpAnchor({hp: hp({current: 99}), anchoredAt: 0}, next, 6_100);
      expect(predictHp(next, 6_100 - anchor).current).toBe(100);
    });

    it('follows the server forwards', () => {
      expect(hpAnchor(previous, hp({current: 52, progress: 0.5}), 12_100)).toBe(12_100);
    });

    it('shows real damage, however small', () => {
      expect(hpAnchor(previous, hp({current: 51}), 12_000)).toBe(12_000);
      const slow = hp({regenPerHour: 12.5});
      expect(hpAnchor({hp: slow, anchoredAt: 0}, hp({regenPerHour: 12.5, current: 49}), 12_000)).toBe(12_000);
    });

    it('starts over when the rate changes or stops', () => {
      expect(hpAnchor(previous, hp({current: 51, progress: 0.95, regenPerHour: 300}), 12_100)).toBe(12_100);
      expect(hpAnchor(previous, hp({current: 51, progress: 0.95, regenPerHour: 0}), 12_100)).toBe(12_100);
    });
  });

  describe('nextRefreshDelay', () => {
    it('is null when nothing is due to change', () => {
      expect(nextRefreshDelay(undefined, 0, 0)).toBeNull();
      expect(nextRefreshDelay(hp(), 0, 0)).toBeNull();
      expect(nextRefreshDelay(hp(), 0, 3)).toBeNull();
    });

    it('waits until just after the change, minus the time already passed', () => {
      expect(nextRefreshDelay(hp({nextChangeInSeconds: 4}), 0, 0)).toBe(4_250);
      expect(nextRefreshDelay(hp({nextChangeInSeconds: 60}), 20_000, 0)).toBe(40_250);
    });

    it('never asks more often than every 2 seconds', () => {
      expect(nextRefreshDelay(hp({nextChangeInSeconds: 0}), 0, 0)).toBe(2_000);
      expect(nextRefreshDelay(hp({nextChangeInSeconds: 1}), 90_000, 0)).toBe(2_000);
    });

    it('backs off after failures, up to 5 minutes', () => {
      const due = hp({nextChangeInSeconds: 0});
      expect([1, 2, 3, 20].map(failures => nextRefreshDelay(due, 0, failures))).toEqual([15_000, 30_000, 60_000, 300_000]);
    });

    it('caps far-off changes', () => {
      expect(nextRefreshDelay(hp({nextChangeInSeconds: 90 * 24 * 3600}), 0, 0)).toBe(3_600_000);
    });
  });

  it('formats the countdown', () => {
    expect([0.2, 4, 59.5, 192, 3792].map(formatCountdown)).toEqual(['0:01', '0:04', '1:00', '3:12', '1:03:12']);
  });

  it('formats seconds, minutes and hours', () => {
    expect([0.2, 48, 59.5, 168, 128, 3599.5, 7920, 7981, 86400].map(formatDuration)).toEqual([
      '1 s', '48 s', '1 min 00 s', '2 min 48 s', '2 min 08 s', '1 h 00 min', '2 h 12 min', '2 h 14 min', '24 h 00 min',
    ]);
  });
});
