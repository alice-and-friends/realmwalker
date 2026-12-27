import {booleanAttribute, ChangeDetectionStrategy, Component, Input} from '@angular/core';

export type ButtonKind = 'primary' | 'secondary' | 'realmwalker-brand' | 'destructive' | 'success';
export type ButtonSize = 'full' | 'compact' | 'icon';

// The brand and destructive have the same red for now. They are two kinds, so that one can change without the other
const colors = {primary: 'dark', secondary: undefined, 'realmwalker-brand': 'danger', destructive: 'danger', success: 'success'};

// Ionic's button as on Android, on every phone, with the game's own corners and secondary color.
@Component({
  selector: 'app-button',
  templateUrl: './button.component.html',
  styleUrls: ['./button.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
  host: {
    '[class]': 'size',
    '[class.off]': 'off',
    '[class.see-through]': 'seeThrough',
    '[class.secondary]': 'kind === "secondary" && size !== "icon"',
    '[attr.aria-label]': 'null', // It belongs on the real button
  },
})
export class ButtonComponent {
  @Input() kind: ButtonKind = 'primary'; // An icon button looks the same in every kind
  @Input() size: ButtonSize = 'full';
  @Input({transform: booleanAttribute}) disabled = false;
  @Input({transform: booleanAttribute}) busy = false;
  @Input({transform: booleanAttribute}) seeThrough = false; // On a picture
  @Input() busyLabel = ''; // Such as "Equipping". Without it, the button keeps its own label
  @Input('aria-label') name?: string; // eslint-disable-line @angular-eslint/no-input-rename -- as on any button

  get off() {
    return this.disabled || this.busy;
  }

  get color() {
    return this.size === 'icon' ? 'medium' : colors[this.kind];
  }

  get fill() {
    if (this.size === 'icon') return 'clear';
    return this.kind === 'secondary' ? 'outline' : 'solid';
  }

  get hidesLabel() {
    return this.busy && (!!this.busyLabel || this.size === 'icon');
  }
}
