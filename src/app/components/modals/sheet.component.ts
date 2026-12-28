import {ChangeDetectionStrategy, Component, EventEmitter, Input, Output} from '@angular/core';
import type {ModalOptions} from '@ionic/angular/lazy';

// How every sheet opens: over 60% of the screen, and it can be dragged to 85% or down to close. Ionic draws the handle.
export const SHEET_OPTIONS: Partial<ModalOptions> = {breakpoints: [0, 0.6, 0.85], initialBreakpoint: 0.6, handleBehavior: 'none'};

// A modal that slides up over part of the map
@Component({
  selector: 'app-sheet',
  templateUrl: './modal.html',
  styleUrls: ['./modal.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class SheetComponent {
  @Input() heading = '';
  @Output() closed = new EventEmitter<void>(); // With the X. Ionic closes it when it is swiped down or the map is tapped
}
