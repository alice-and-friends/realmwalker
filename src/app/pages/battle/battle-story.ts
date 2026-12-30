import {Injectable} from "@angular/core";
import {Subject, Subscription, timeout} from "rxjs";
import {ApiService} from "../../services/api.service";
import {Battle, BattleEvent, BattleLogTurn, BattleTurnResult} from "../../models/battle";
import {BattleParticipant} from "../../models/battle-participant";
import {FLEE, PlayerAction} from "../../models/player-action";
import {TextPart} from "../../models/typed-text";

export const EVENT_MS = 3_000;
const MOVE = -1; // As eventIndex: the line about the player's move, which comes before the first event
// Shown above the line being told
export const EARLIER_LINES = 3;
export const SLOW_AFTER_MS = 5_000;
export const TIMEOUT_MS = 15_000;
// When the screen changes by itself, a tap this soon after was meant for what was there before
export const TAP_GUARD_MS = 300;

// loading -> choosing -> waiting -> telling -> choosing or ended. A request without an answer leads to failed.
export type StoryState = 'loading' | 'choosing' | 'waiting' | 'failed' | 'telling' | 'ended';

// Runs a battle for BattlePage: sends the player's moves, and tells what happened one event at a time
@Injectable()
export class BattleStory {
  state: StoryState = 'loading';
  battle: Battle | undefined; // As of the last completely told turn
  player: BattleParticipant | undefined; // The fighters as of the event being told
  opponent: BattleParticipant | null | undefined;
  slow = false; // Waiting for longer than usual
  timerRuns: number[] = []; // A new number each time the 3 s start, empty without a timer. Restarts the progress bar.
  eventIndex = MOVE;
  tellingMove = false; // The line about the player's move has its 3 s, also if the answer is there already
  tapsBlocked = false;
  readonly requested = new Subject<void>(); // There may be more to tell
  readonly failed = new Subject<void>(); // Nothing more to tell unless the player tries again
  readonly loaded = new Subject<Battle>(); // As the server has it now
  readonly decided = new Subject<void>(); // The last turn has been played, but not told yet
  readonly ended = new Subject<void>(); // The whole battle has been told, or can't be opened
  notFound = false; // There is no such battle, or it isn't this player's
  endedHere = false; // The player saw the end just now, rather than opening a battle from before

  private battleId: string | undefined; // Undefined while closed
  private result: BattleTurnResult | undefined; // The turn being told, or about to be
  private moveText = '';
  private pending: { action: PlayerAction, turn: number } | undefined; // Sent, not answered yet
  private notice = ''; // Why the battle was loaded again
  private logOpen = false;
  private timerRun = 0;
  private request: Subscription | undefined;
  private slowTimer: ReturnType<typeof setTimeout> | undefined;
  private eventTimer: ReturnType<typeof setTimeout> | undefined;
  private tapGuardTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(private api: ApiService) {}

  open(battleId: string) {
    this.close();
    this.battleId = battleId;
    document.addEventListener('visibilitychange', this.updateEventTimer);
    this.load();
  }

  // Leaves no timer, listener or request behind
  close() {
    this.battleId = undefined;
    this.request?.unsubscribe();
    document.removeEventListener('visibilitychange', this.updateEventTimer);
    [this.slowTimer, this.eventTimer, this.tapGuardTimer].forEach(clearTimeout);
    this.battle = this.player = this.opponent = this.result = this.pending = undefined;
    this.state = 'loading';
    this.notice = '';
    this.logOpen = this.tapsBlocked = this.slow = this.tellingMove = this.endedHere = this.notFound = false;
    this.timerRuns = [];
  }

  get isOpen(): boolean {
    return this.battleId !== undefined;
  }

  get events(): BattleEvent[] {
    return this.result?.events ?? [];
  }

  get text(): string {
    switch (this.state) {
      case 'loading': return this.battle ? '' : 'Loading the battle';
      case 'choosing': return this.notice;
      case 'waiting': return this.moveText;
      case 'failed': return 'No answer from the server';
      case 'telling': return this.events[this.eventIndex].text;
      case 'ended': return ''; // BattlePage shows the ending instead
    }
  }

  // Of the text, for its colors
  get parts(): TextPart[] | undefined {
    return this.state === 'telling' ? this.events[this.eventIndex].parts : undefined;
  }

  // The lines above the one being told, or above the player's move while waiting, also of turns before. The index counts
  // from the first line of the battle. The player's move is only there during its turn, and not in the log.
  get earlier(): {index: number, text: string, parts?: TextPart[]}[] {
    if (this.state !== 'telling' && this.state !== 'waiting') return [];
    const lines = this.log.flatMap(turn => turn.lines);
    if (this.state === 'telling') {
      lines.splice(-(this.eventIndex + 1), 0, {text: this.moveText});
      lines.pop(); // Being told
    }
    return lines.map((line, index) => ({...line, index})).slice(-EARLIER_LINES);
  }

  // With what has been told of the current turn
  get log(): BattleLogTurn[] {
    if (!this.battle) return [];
    if (this.state !== 'telling') return this.battle.log;

    const {log, turn} = this.battle;
    const told = this.events.slice(0, this.eventIndex + 1).map(({text, parts}) => ({text, parts}));
    const before = log.find(entry => entry.turn === turn)?.lines ?? [];
    return [...log.filter(entry => entry.turn !== turn), {turn, lines: [...before, ...told]}];
  }

  get reducedMotion(): boolean {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  canPlay(action: PlayerAction | undefined): boolean {
    return this.state === 'choosing' && !!action && !action.disabled;
  }

  play(action: PlayerAction | undefined) {
    if (!this.canPlay(action) || this.tapsBlocked) return;
    this.pending = {action: action!, turn: this.battle!.turn};
    this.notice = '';
    this.send();
  }

  // Sends the same turn and action again, so it can't be played twice
  retry() {
    if (this.state !== 'failed') return;
    this.pending ? this.send() : this.load();
  }

  // The battle has moved on elsewhere, such as in another tab
  reload() {
    if (this.state === 'choosing') this.load();
  }

  // On to the next line
  tap() {
    if ((this.state === 'telling' || this.tellingMove) && !this.tapsBlocked) this.next();
  }

  // The story waits while the log covers it
  setLogOpen(open: boolean) {
    this.logOpen = open;
    this.updateEventTimer();
  }

  private load(notice = '') {
    this.state = 'loading';
    this.pending = undefined;
    this.notice = notice;
    this.requested.next();
    this.request?.unsubscribe();
    this.request = this.api.getBattle(this.battleId!).pipe(timeout({first: TIMEOUT_MS})).subscribe({
      next: battle => {
        this.loaded.next(battle);
        this.show(battle);
      },
      error: error => {
        if (!isRejection(error)) {
          this.fail();
          return;
        }
        // Not this player's battle, for example. Trying again won't help.
        this.battle = this.player = this.opponent = undefined;
        this.state = 'ended';
        this.notFound = error.status === 404;
        this.ended.next();
      },
    });
  }

  private send() {
    const {action, turn} = this.pending!;
    this.state = 'waiting';
    this.moveText = action.key === FLEE ? 'You turn to run' : `You use ${action.name}`;
    this.eventIndex = MOVE;
    this.tellingMove = !this.reducedMotion; // Without a timer it would take one more tap each turn
    this.updateEventTimer();
    this.blockTaps(); // The tap on the move reaches the box around it too
    this.slowTimer = setTimeout(() => this.slow = true, SLOW_AFTER_MS);
    this.requested.next();
    this.request?.unsubscribe();
    this.request = this.api.submitBattleAction(this.battleId!, turn, action).pipe(timeout({first: TIMEOUT_MS})).subscribe({
      next: result => {
        this.stopWaiting();
        this.receive(result);
      },
      error: error => {
        this.stopWaiting();
        this.tellingMove = false;
        this.updateEventTimer();
        if (!isRejection(error)) {
          this.fail();
        } else if (error.status === 409 && error.error?.battle) { // Ended, or already at another turn
          const battle = new Battle(error.error.battle);
          this.loaded.next(battle);
          this.show(battle);
        } else {
          this.load('That didn\'t work. Choose again.');
        }
      },
    });
  }

  private fail() {
    this.state = 'failed';
    this.failed.next();
  }

  private stopWaiting() {
    clearTimeout(this.slowTimer);
    this.slow = false;
  }

  private show(battle: Battle) {
    this.battle = battle;
    this.player = battle.player;
    this.opponent = battle.opponent;
    this.result = this.pending = undefined;
    this.state = battle.ended ? 'ended' : 'choosing';
    this.updateEventTimer();
    this.blockTaps();
    if (battle.ended) this.ended.next();
  }

  private receive(result: BattleTurnResult) {
    this.result = result;
    this.pending = undefined;
    if (result.battle.ended) {
      this.endedHere = true;
      this.decided.next();
    }
    if (this.tellingMove) return;
    this.tell();
    this.blockTaps();
  }

  private tell() {
    if (!this.events.length) return this.show(this.result!.battle);
    this.state = 'telling';
    this.tellEvent(0);
  }

  private tellEvent(index: number) {
    this.eventIndex = index;
    const event = this.events[index];
    this.player = this.player!.at(event.player);
    this.opponent = this.opponent?.at(event.opponent);
    this.updateEventTimer();
  }

  private next() {
    if (this.tellingMove) {
      this.tellingMove = false;
      this.result ? this.tell() : this.updateEventTimer(); // Without an answer the dots take over
    } else if (this.eventIndex + 1 < this.events.length) {
      this.tellEvent(this.eventIndex + 1);
    } else {
      this.show(this.result!.battle);
    }
  }

  // Gives the current line its full time again, or none while nobody can see it
  private updateEventTimer = () => {
    clearTimeout(this.eventTimer);
    this.timerRuns = [];
    if ((this.state !== 'telling' && !this.tellingMove) || this.logOpen || document.hidden || this.reducedMotion) return;

    this.timerRuns = [++this.timerRun];
    this.eventTimer = setTimeout(() => {
      this.next();
      this.blockTaps();
    }, EVENT_MS);
  };

  private blockTaps() {
    clearTimeout(this.tapGuardTimer);
    this.tapsBlocked = true;
    this.tapGuardTimer = setTimeout(() => this.tapsBlocked = false, TAP_GUARD_MS);
  }
}

// The server answered, and didn't accept the request. Anything else may work when tried again. So may a refused login
// (401), after logging in again, which UserService sees to, and a request that was one too many (429).
function isRejection(error: any): boolean {
  return error?.status >= 400 && error.status < 500 && ![401, 429].includes(error.status);
}
