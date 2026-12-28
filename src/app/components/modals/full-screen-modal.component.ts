import {ChangeDetectionStrategy, Component, EventEmitter, Input, Output} from '@angular/core';

// A modal that covers everything
@Component({
  selector: 'app-full-screen-modal',
  templateUrl: './modal.html',
  styleUrls: ['./modal.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class FullScreenModalComponent {
  @Input() heading = '';
  @Output() closed = new EventEmitter<void>(); // With the X
}
