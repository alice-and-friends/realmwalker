import {booleanAttribute, ChangeDetectionStrategy, Component, Input} from '@angular/core';

export type ButtonKind = 'primary' | 'secondary' | 'destructive' | 'success';
export type ButtonSize = 'full' | 'compact' | 'icon';

// The look of every button. It sits on a real <button>, so aria-label, (click) and other directives work as usual.
@Component({
  // eslint-disable-next-line @angular-eslint/component-selector -- an attribute keeps the native button
  selector: 'button[appButton]',
  templateUrl: './button.component.html',
  styleUrls: ['./button.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
  host: {
    type: 'button',
    class: 'rw-button',
    '[class.secondary]': 'kind === "secondary"',
    '[class.destructive]': 'kind === "destructive"',
    '[class.success]': 'kind === "success"',
    '[class.compact]': 'size === "compact"',
    '[class.icon]': 'size === "icon"',
    '[disabled]': 'disabled || busy',
  },
})
export class ButtonComponent {
  @Input() kind: ButtonKind = 'primary'; // An icon button looks the same in every kind
  @Input() size: ButtonSize = 'full';
  @Input({transform: booleanAttribute}) disabled = false;
  @Input({transform: booleanAttribute}) busy = false;
  @Input() busyLabel = ''; // Such as "Equipping". Without it, the button keeps its own label
}
