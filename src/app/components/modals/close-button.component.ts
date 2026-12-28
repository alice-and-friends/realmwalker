import {ChangeDetectionStrategy, Component} from '@angular/core';

// The X in the top corner of a modal. It brings its own label for screen readers, so no screen can forget it.
@Component({
  selector: 'app-close-button',
  template: '<app-button size="icon" aria-label="Close"><ion-icon name="close" aria-hidden="true"></ion-icon></app-button>',
  styles: ':host { display: inline-block; pointer-events: none; }', // Only the button takes presses, as in app-button
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class CloseButtonComponent {}
