import {Component, Input} from '@angular/core';
import {ActiveBattle} from "../../../models/user";

// On the map during a battle. A failsafe: normally the map can't be reached then, but a battle can start in another tab.
@Component({
  selector: 'app-battle-strip',
  templateUrl: './battle-strip.component.html',
  styleUrls: ['./battle-strip.component.scss'],
  standalone: false,
})
export class BattleStripComponent {
  @Input({required: true}) battle!: ActiveBattle;

  get title(): string {
    const {opponentName, opponentType} = this.battle;
    if (!opponentName) return 'You are in a battle';
    return `You are fighting ${opponentType === 'user' ? '' : article(opponentName) + ' '}${opponentName}`;
  }
}

// By sound, as far as spelling tells: an Ink Blob, a Unicorn
function article(name: string): string {
  return /^(?!uni|eu|one\b)[aeiou]/i.test(name) ? 'an' : 'a';
}
