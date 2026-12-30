import {HttpErrorResponse} from "@angular/common/http";
import {fakeAsync, tick} from "@angular/core/testing";
import {Subject} from "rxjs";
import {Battle, BattleTurnResult} from "../../models/battle";
import {PlayerAction} from "../../models/player-action";
import {BattleStory, EVENT_MS, SLOW_AFTER_MS, TAP_GUARD_MS, TIMEOUT_MS} from "./battle-story";
import {battleData, bleeding, death, fighters, flee, poison, potion, strike, told, turnData, used} from "./battle-test-data";

describe('BattleStory', () => {
  let loads: Subject<Battle>[];
  let sent: { battleId: string, turn: number, action: PlayerAction, answer: Subject<BattleTurnResult> }[];
  let story: BattleStory;
  let hidden: boolean;
  let reducedMotion: boolean;

  beforeEach(() => {
    loads = [];
    sent = [];
    hidden = reducedMotion = false;
    spyOnProperty(document, 'hidden').and.callFake(() => hidden);
    spyOn(window, 'matchMedia').and.callFake(() => ({matches: reducedMotion}) as MediaQueryList);
    story = new BattleStory({
      getBattle: () => {
        loads.push(new Subject());
        return loads[loads.length - 1];
      },
      submitBattleAction: (battleId: string, turn: number, action: PlayerAction) => {
        sent.push({battleId, turn, action, answer: new Subject()});
        return sent[sent.length - 1].answer;
      },
    } as any);
  });

  const last = <T>(items: T[]): T => items[items.length - 1];
  const passTapGuard = () => tick(TAP_GUARD_MS);
  const move = (key: string) => story.battle!.availableActions.find(action => action.key === key);

  function start(values: object = {}) {
    story.open('battle-1');
    last(loads).next(new Battle(battleData(values)));
    passTapGuard();
  }

  function answer(data: object = turnData()) {
    last(sent).answer.next(new BattleTurnResult(data));
  }

  // The first event is the line about the player's move, which is there from the tap on. After its 3 s comes the second.
  function answerAndTell(data: object = turnData()) {
    answer(data);
    tick(EVENT_MS);
  }

  function reject(status: number, error: object = {}) {
    last(sent).answer.error(new HttpErrorResponse({status, error}));
  }

  function setHidden(value: boolean) {
    hidden = value;
    document.dispatchEvent(new Event('visibilitychange'));
  }

  // Every test ends with this. fakeAsync fails if a timer is left.
  const finish = () => story.close();

  describe('opening', () => {
    it('loads the battle, then lets the player choose', fakeAsync(() => {
      story.open('battle-1');
      expect(story.state).toBe('loading');
      last(loads).next(new Battle(battleData()));
      expect(story.state).toBe('choosing');
      expect(story.text).toBe('');
      expect(story.opponent!.hp).toBe(49);
      finish();
    }));

    it('can try again when there is no answer', fakeAsync(() => {
      story.open('battle-1');
      tick(TIMEOUT_MS);
      expect(story.state).toBe('failed');
      story.retry();
      expect(story.state).toBe('loading');
      expect(loads.length).toBe(2);
      last(loads).next(new Battle(battleData()));
      expect(story.state).toBe('choosing');
      expect(sent).toEqual([]);
      finish();
    }));

    it('offers only the way back when the server refuses', fakeAsync(() => {
      story.open('battle-1');
      last(loads).error(new HttpErrorResponse({status: 404}));
      expect(story.state).toBe('ended');
      expect(story.battle).toBeUndefined();
      finish();
    }));

    it('goes straight to the end of a battle from before', fakeAsync(() => {
      ['won', 'lost', 'fled', 'abandoned', null].forEach(endReason => {
        start({status: endReason === 'abandoned' ? 'abandoned' : 'completed', endReason});
        expect(story.state).toBe('ended');
        expect(story.endedHere).toBeFalse();
      });
      finish();
    }));
  });

  describe('playing a move', () => {
    it('waits right after the tap', fakeAsync(() => {
      start();
      story.play(move('unarmed_strike'));
      expect(story.state).toBe('waiting');
      expect(story.text).toBe('You use Unarmed Strike.');
      expect(sent.length).toBe(1);
      expect(sent[0].battleId).toBe('battle-1');
      expect(sent[0].turn).toBe(3);
      expect(sent[0].action).toEqual(new PlayerAction(strike));
      finish();
    }));

    it('sends a double tap only once', fakeAsync(() => {
      start();
      story.play(move('unarmed_strike'));
      story.play(move('unarmed_strike'));
      story.play(move('flee'));
      expect(sent.length).toBe(1);
      finish();
    }));

    it('ignores disabled moves', fakeAsync(() => {
      start({availableActions: [{...strike, disabled: true}, {...flee, disabled: true}]});
      expect(story.canPlay(move('unarmed_strike'))).toBeFalse();
      story.play(move('unarmed_strike'));
      story.play(move('flee'));
      expect(sent).toEqual([]);
      finish();
    }));

    it('says so when it takes long', fakeAsync(() => {
      start();
      story.play(move('unarmed_strike'));
      tick(SLOW_AFTER_MS - 1);
      expect(story.slow).toBeFalse();
      tick(1);
      expect(story.slow).toBeTrue();
      answer();
      expect(story.slow).toBeFalse();
      finish();
    }));
  });

  describe('the line about the move', () => {
    const shown = () => [story.state, story.text, story.announcing];
    const dots = ['waiting', 'You use Unarmed Strike.', false];

    it('has its 3 s from the tap on, however fast the answer is', fakeAsync(() => {
      start();
      story.play(move('unarmed_strike'));
      const [run] = story.timerRuns;
      expect(run).toBeDefined(); // The progress bar runs
      tick(100);
      answer();
      expect(story.timerRuns).toEqual([run]); // And doesn't start again
      expect(story.log.at(-1)).toEqual({turn: 3, lines: [used]}); // In the log from now on
      tick(EVENT_MS - 101);
      expect(story.text).toBe('You use Unarmed Strike.');
      tick(1);
      expect(story.text).toBe('One.');
      tick(EVENT_MS - 1);
      expect(story.text).toBe('One.');
      finish();
    }));

    it('gives way to the dots without an answer by then, and the story starts with the answer', fakeAsync(() => {
      start();
      story.play(move('unarmed_strike'));
      tick(EVENT_MS);
      expect(shown()).toEqual(dots);
      expect(story.timerRuns).toEqual([]);
      tick(500);
      answer();
      expect(story.text).toBe('One.');
      story.tap(); // Meant for the line before
      expect(story.text).toBe('One.');
      finish();
    }));

    it('can be skipped, with and without an answer, but not by a double tap on the move', fakeAsync(() => {
      start();
      story.play(move('unarmed_strike'));
      answer();
      story.tap();
      expect(story.text).toBe('You use Unarmed Strike.');
      passTapGuard();
      story.tap();
      expect(story.text).toBe('One.');
      finish();

      start();
      story.play(move('unarmed_strike'));
      passTapGuard();
      story.tap();
      expect(shown()).toEqual(dots);
      story.tap();
      expect(shown()).toEqual(dots);
      answer();
      expect(story.text).toBe('One.');
      finish();
    }));

    it('makes way for what the server says first instead, which has its full time', fakeAsync(() => {
      start();
      story.play(move('unarmed_strike'));
      tick(2_000);
      answer({battle: battleData(), events: [{text: 'The snake has already been defeated.'}, {text: 'More.'}]});
      expect(story.text).toBe('The snake has already been defeated.');
      expect(story.log.at(-1)!.lines.map(({text}) => text)).toEqual(['The snake has already been defeated.']);
      tick(EVENT_MS - 1);
      expect(story.text).toBe('The snake has already been defeated.');
      tick(1);
      expect(story.text).toBe('More.');
      finish();
    }));

    it('is not held with reduced motion, which has no timer', fakeAsync(() => {
      reducedMotion = true;
      start();
      story.play(move('unarmed_strike'));
      expect(shown()).toEqual(dots);
      answer();
      expect(story.text).toBe('One.');
      finish();
    }));

    it('makes way at once when something went wrong', fakeAsync(() => {
      start();
      story.play(move('unarmed_strike'));
      reject(0);
      expect(story.state).toBe('failed');
      expect(story.timerRuns).toEqual([]);
      tick(EVENT_MS);
      expect(story.state).toBe('failed');
      finish();
    }));
  });

  describe('without an answer', () => {
    for (const [name, fail] of [
      ['a timeout', () => tick(TIMEOUT_MS)],
      ['no connection', () => reject(0)],
      ['a server error', () => reject(500)],
    ] as [string, () => void][]) {
      it(`sends the same turn and action again after ${name}`, fakeAsync(() => {
        start();
        story.play(move('use_item'));
        fail();
        expect(story.state).toBe('failed');
        expect(story.slow).toBeFalse();
        expect(story.canPlay(move('flee'))).toBeFalse();

        story.retry();
        expect(story.state).toBe('waiting');
        expect(sent.length).toBe(2);
        expect(sent[1].turn).toBe(sent[0].turn);
        expect(sent[1].action).toEqual(new PlayerAction(potion));
        answerAndTell(turnData(potion.announcement));
        expect(story.text).toBe('One.');
        finish();
      }));
    }

    it('ignores a late answer to a request that was given up', fakeAsync(() => {
      start();
      story.play(move('unarmed_strike'));
      tick(TIMEOUT_MS);
      story.retry();
      sent[0].answer.next(new BattleTurnResult(turnData()));
      expect(story.state).toBe('waiting');
      finish();
    }));

    it('retries only once per tap', fakeAsync(() => {
      start();
      story.play(move('unarmed_strike'));
      reject(0);
      story.retry();
      story.retry();
      expect(sent.length).toBe(2);
      finish();
    }));
  });

  describe('when the server refuses', () => {
    it('goes on from the battle in a 409', fakeAsync(() => {
      start();
      story.play(move('unarmed_strike'));
      reject(409, {error: 'stale_turn', battle: battleData({turn: 9})});
      expect(story.state).toBe('choosing');
      expect(story.battle!.turn).toBe(9);
      expect(loads.length).toBe(1);

      passTapGuard();
      story.play(move('unarmed_strike'));
      expect(last(sent).turn).toBe(9);
      reject(409, {error: 'battle_ended', battle: battleData({status: 'completed', endReason: 'lost'})});
      expect(story.state).toBe('ended');
      expect(story.endedHere).toBeFalse(); // Who knows when it did
      finish();
    }));

    it('loads the battle again for other errors, and says so', fakeAsync(() => {
      start();
      story.play(move('unarmed_strike'));
      reject(422, {error: 'invalid_move'});
      expect(story.state).toBe('loading');
      last(loads).next(new Battle(battleData()));
      expect(story.state).toBe('choosing');
      expect(story.text).toBe('That didn\'t work. Choose again.');

      passTapGuard();
      story.play(move('unarmed_strike'));
      expect(story.text).toBe('You use Unarmed Strike.');
      finish();
    }));
  });

  describe('telling', () => {
    function startTelling() {
      start();
      story.play(move('unarmed_strike'));
      answerAndTell();
    }

    it('shows each event for 3 s, with its HP and conditions', fakeAsync(() => {
      startTelling();
      const shown = () => [
        story.text, story.player!.hp, story.opponent!.hp,
        story.player!.conditions.map(({key}) => key), story.opponent!.conditions.map(({key}) => key),
      ];
      expect(shown()).toEqual(['One.', 62, 40, [], ['poison']]);
      tick(EVENT_MS - 1);
      expect(story.text).toBe('One.');
      tick(1);
      expect(shown()).toEqual(['Two.', 62, 38, [], ['poison']]);
      expect(story.battle!.turn).toBe(3);
      tick(EVENT_MS);
      expect(shown()).toEqual(['Three.', 57, 38, ['bleeding'], ['poison']]);
      expect(story.canPlay(move('unarmed_strike'))).toBeFalse();
      expect(story.canPlay(move('flee'))).toBeFalse();

      tick(EVENT_MS);
      expect(story.state).toBe('choosing');
      expect(story.battle!.turn).toBe(4);
      expect(story.player).toBe(story.battle!.player);
      finish();
    }));

    it('keeps the name, level and max HP, and what an event leaves out', fakeAsync(() => {
      start();
      story.play(move('unarmed_strike'));
      answerAndTell({battle: battleData(), events: [used, {text: 'Hit.', opponent: {hp: 40}}]});
      expect(story.player).toEqual(story.battle!.player);
      expect(story.opponent!.hp).toBe(40);
      expect(story.opponent!.name).toBe('Fire Snake');
      expect(story.opponent!.maxHp).toBe(100);
      finish();
    }));

    it('goes on at once with a tap, and then gives the full time', fakeAsync(() => {
      startTelling();
      tick(2_000);
      story.tap();
      expect(story.text).toBe('Two.');
      tick(EVENT_MS - 1);
      expect(story.text).toBe('Two.');
      tick(1);
      expect(story.text).toBe('Three.');
      finish();
    }));

    it('does not skip two events when a tap and the timer come together', fakeAsync(() => {
      startTelling();
      tick(EVENT_MS); // Just before the tap
      story.tap();
      expect(story.text).toBe('Two.');

      tick(EVENT_MS - 1);
      story.tap(); // Just before the timer
      tick(1);
      expect(story.text).toBe('Three.');
      finish();
    }));

    it('does not play a move with a tap meant for the last event', fakeAsync(() => {
      startTelling();
      passTapGuard();
      story.tap();
      story.tap();
      story.tap();
      expect(story.state).toBe('choosing');
      story.play(move('unarmed_strike'));
      expect(sent.length).toBe(1);
      passTapGuard();
      story.play(move('unarmed_strike'));
      expect(sent.length).toBe(2);
      finish();
    }));

    it('waits while the log is open', fakeAsync(() => {
      startTelling();
      tick(2_900);
      const [run] = story.timerRuns;
      story.setLogOpen(true);
      expect(story.timerRuns).toEqual([]);
      tick(60_000);
      expect(story.text).toBe('One.');

      story.setLogOpen(false);
      expect(story.timerRuns.length).toBe(1);
      expect(story.timerRuns[0]).not.toBe(run); // Restarts the progress bar
      tick(EVENT_MS - 1);
      expect(story.text).toBe('One.');
      tick(1);
      expect(story.text).toBe('Two.');
      finish();
    }));

    it('waits when the answer comes while the log is open', fakeAsync(() => {
      start();
      story.play(move('unarmed_strike'));
      story.setLogOpen(true);
      answer();
      tick(60_000);
      expect(story.text).toBe('You use Unarmed Strike.');
      story.setLogOpen(false);
      tick(EVENT_MS);
      expect(story.text).toBe('One.');
      finish();
    }));

    it('waits while the page is hidden, also when the log is closed meanwhile', fakeAsync(() => {
      startTelling();
      tick(1_000);
      setHidden(true);
      story.setLogOpen(true);
      story.setLogOpen(false);
      tick(60_000);
      expect(story.text).toBe('One.');

      setHidden(false);
      tick(EVENT_MS - 1);
      expect(story.text).toBe('One.');
      tick(1);
      expect(story.text).toBe('Two.');
      finish();
    }));

    it('has no timer with reduced motion', fakeAsync(() => {
      reducedMotion = true;
      startTelling();
      expect(story.timerRuns).toEqual([]);
      tick(60_000);
      expect(story.text).toBe('One.');
      story.tap();
      expect(story.text).toBe('Two.');
      finish();
    }));

    it('gives the three lines before the one being told', fakeAsync(() => {
      start();
      expect(story.earlier).toEqual([]);
      story.play(move('unarmed_strike'));
      const earlier = () => story.earlier.map(line => [line.index, line.text]);
      expect(earlier()).toEqual([[0, 'Earlier.']]); // Waiting
      answerAndTell();
      expect(earlier()).toEqual([[0, 'Earlier.'], [1, 'You use Unarmed Strike.']]);
      passTapGuard();
      story.tap();
      expect(earlier()).toEqual([[0, 'Earlier.'], [1, 'You use Unarmed Strike.'], [2, 'One.']]);
      story.tap();
      expect(earlier()).toEqual([[1, 'You use Unarmed Strike.'], [2, 'One.'], [3, 'Two.']]);
      story.tap();
      expect(story.state).toBe('choosing');
      expect(story.earlier).toEqual([]);
      finish();
    }));

    it('adds what has been told to the log, and no more', fakeAsync(() => {
      startTelling();
      expect(story.log).toEqual([{turn: 2, lines: [{text: 'Earlier.'}]}, {turn: 3, lines: [used, told[0]]}]);
      passTapGuard();
      story.tap();
      expect(story.log[1].lines).toEqual([used, told[0], told[1]]);
      story.tap();
      story.tap();
      expect(story.log).toBe(story.battle!.log);
      finish();
    }));

    it('works without an opponent, when its monster spawn is gone', fakeAsync(() => {
      start({opponent: null});
      story.play(move('unarmed_strike'));
      answerAndTell({battle: battleData({opponent: null, status: 'abandoned', endReason: 'abandoned'}), events: [used, {text: 'Hit.', player: {hp: 60}, opponent: null}]});
      expect(story.text).toBe('Hit.');
      tick(EVENT_MS);
      expect(story.state).toBe('ended');
      finish();
    }));

    it('goes straight on when nothing happened', fakeAsync(() => {
      start();
      story.play(move('unarmed_strike'));
      answer({battle: battleData({turn: 4}), events: []});
      expect(story.state).toBe('choosing');
      expect(story.battle!.turn).toBe(4);
      finish();
    }));
  });

  describe('ending', () => {
    function playLast(key: string, endReason: string, event: object) {
      start();
      story.play(move(key));
      answerAndTell({battle: battleData({status: 'completed', endReason, availableActions: []}), events: [used, event]});
      expect(story.state).toBe('telling');
      tick(EVENT_MS);
      expect(story.state).toBe('ended');
      expect(story.endedHere).toBeTrue();
      expect(story.battle!.endReason).toBe(endReason as any);
    }

    it('tells a win first', fakeAsync(() => {
      playLast('unarmed_strike', 'won', {text: 'It falls.', ...fighters(62, 0)});
      finish();
    }));

    it('tells a loss first', fakeAsync(() => {
      playLast('unarmed_strike', 'lost', {text: 'You fall.', ...fighters(0, 49, [poison, bleeding])});
      finish();
    }));

    it('flees', fakeAsync(() => {
      start();
      story.play(move('flee'));
      expect(story.text).toBe('You flee.');
      answer({battle: battleData({status: 'completed', endReason: 'fled', availableActions: []}), events: [{text: 'You flee.', ...fighters(62, 49)}]});
      tick(EVENT_MS - 1);
      expect(story.text).toBe('You flee.'); // Said once
      tick(1);
      expect(story.state).toBe('ended');
      expect(story.endedHere).toBeTrue();
      finish();
    }));
  });

  describe('leaving', () => {
    it('ignores a late answer', fakeAsync(() => {
      start();
      story.play(move('unarmed_strike'));
      story.close();
      answer();
      expect(story.state).toBe('loading');
      expect(story.battle).toBeUndefined();
    }));

    it('stops loading, waiting and telling', fakeAsync(() => {
      story.open('battle-1');
      story.close();
      expect(last(loads).observed).toBeFalse();

      start();
      story.play(move('unarmed_strike'));
      story.close();
      expect(last(sent).answer.observed).toBeFalse();

      start();
      story.play(move('unarmed_strike'));
      answer();
      story.close(); // fakeAsync fails if a timer is left
      setHidden(false);
      expect(story.timerRuns).toEqual([]);
    }));

    it('starts afresh when opened again', fakeAsync(() => {
      start();
      story.setLogOpen(true);
      story.close();
      start({turn: 5});
      expect(story.battle!.turn).toBe(5);
      story.play(move('unarmed_strike'));
      answerAndTell();
      tick(EVENT_MS);
      expect(story.text).toBe('Two.');
      finish();
    }));
  });

  describe('its end', () => {
    const lost = {status: 'completed', endReason: 'lost', death};
    let calls: string[];

    beforeEach(() => {
      calls = [];
      story.decided.subscribe(() => calls.push('decided'));
      story.ended.subscribe(() => calls.push('ended'));
    });

    it('is known with the answer, and comes after the last event', fakeAsync(() => {
      start();
      story.play(move('unarmed_strike'));
      answer({...turnData(), battle: battleData(lost)});
      expect(calls).toEqual(['decided']);
      tick(4 * EVENT_MS - 1);
      expect(story.text).toBe('Three.');
      expect(calls).toEqual(['decided']);
      tick(1);
      expect(calls).toEqual(['decided', 'ended']);
      finish();
    }));

    it('is not decided by a turn that doesn\'t end it, nor by opening it later', fakeAsync(() => {
      start();
      story.play(move('unarmed_strike'));
      answer();
      expect(calls).toEqual([]);
      start(lost);
      expect(calls).toEqual(['ended']);
      finish();
    }));
  });

  [401, 429].forEach(status => {
    it(`keeps the battle and the turn when it can work later (${status})`, fakeAsync(() => {
      start();
      story.play(move('basic_attack') ?? story.battle!.availableActions[0]);
      reject(status);
      expect(story.state).toBe('failed');
      expect(loads.length).toBe(1);
      story.retry();
      expect(sent.length).toBe(2);
      expect(sent[1].turn).toBe(sent[0].turn);
      finish();
    }));
  });
});
