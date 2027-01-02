import {ChangeDetectionStrategy, Component, EventEmitter, Input, Output} from '@angular/core';
import type {ModalOptions} from '@ionic/angular/lazy';

export type FloatingPosition = 'bottom' | 'middle';

// How a floating modal opens. What the classes do is in global.scss, because Ionic's own element around it has them.
export const FLOATING_OPTIONS: Record<FloatingPosition, Partial<ModalOptions>> = {
  bottom: {cssClass: ['framed-modal', 'at-bottom']},
  middle: {cssClass: 'framed-modal'},
};

// A framed box that floats over the screen and is as tall as what is in it
@Component({
  selector: 'app-floating-modal',
  template: `
    <app-close-button (click)="closed.emit()"></app-close-button>
    <div class="scroll">
      @if (above) {<small>{{above}}</small>}
      <h1>{{heading}}</h1>
      <ng-content></ng-content>
    </div>`,
  styleUrls: ['./floating-modal.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class FloatingModalComponent {
  @Input({required: true}) heading = '';
  @Input() above = ''; // A small line over the heading that says what kind of thing it is
  @Output() closed = new EventEmitter<void>(); // With the X. Ionic closes it with a tap outside, or Back on Android
}
