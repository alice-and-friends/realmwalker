import {ChangeDetectionStrategy, Component, Input} from '@angular/core';
import {TextPart} from "../../models/typed-text";

// A TypedText with its words and numbers in the colors of their damage types. Screen readers get the text in one piece,
// because some stop at every colored part. Muted parts, such as "(3 overkill)", are grey.
@Component({
  selector: 'app-typed-text',
  templateUrl: './typed-text.component.html',
  styleUrls: ['./typed-text.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class TypedTextComponent {
  @Input({required: true}) text!: string;
  @Input() parts: TextPart[] | undefined;

  get colored(): boolean {
    return !!this.parts?.some(({damageType, muted}) => damageType || muted);
  }
}
