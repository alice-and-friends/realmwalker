import {ChangeDetectionStrategy, Component, EventEmitter, Input, Output} from '@angular/core';

// A modal that covers everything
@Component({
  selector: 'app-full-screen-modal',
  templateUrl: './modal.html',
  styleUrls: ['./modal.scss'],
  // Room for the home bar of an iPhone below the content. Ionic sets this itself, but doesn't find content this deep in a modal.
  // A footer has room of its own.
  styles: ':host ::ng-deep > ion-content:last-child { --internal-content-safe-area-padding-bottom: var(--ion-safe-area-bottom, 0px); }',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class FullScreenModalComponent {
  @Input() heading = '';
  @Output() closed = new EventEmitter<void>(); // With the X
}
