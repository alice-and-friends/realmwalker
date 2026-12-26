import {ChangeDetectionStrategy, Component} from '@angular/core';

// The scene behind a battle and its ending. Fills its container; what is on it needs a position of its own.
@Component({
  selector: 'app-battle-background',
  template: '<div class="mountains"></div><div class="ground"></div>',
  styleUrls: ['./battle-background.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class BattleBackgroundComponent {}
