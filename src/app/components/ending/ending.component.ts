import {ChangeDetectionStrategy, Component, ElementRef, Input, ViewChild} from '@angular/core';

// died: just now, with respawning still ahead. lost: a defeat from before the player respawned.
export type EndingKind = 'won' | 'fled' | 'died' | 'lost' | 'over' | 'unavailable' | 'unfinished' | 'abandon';

interface EndingText {
  title: string
  icon?: 'banner' | 'run' | 'tombstone'
  text?: string
  quote?: string
}

const ENDINGS: Record<EndingKind, EndingText> = {
  won: {title: 'Victory!', icon: 'banner', quote: 'With valor and determination, you have conquered the beast.'},
  fled: {
    title: 'You got away',
    icon: 'run',
    quote: 'You managed to escape the clutches of danger just in time. Live to fight another day, brave adventurer!',
  },
  died: {
    title: 'Defeat',
    icon: 'tombstone',
    text: 'You are dead.',
    quote: 'Alas! Brave adventurer, you have met a sad fate. But do not despair, for the gods will bring you back into the world in exchange for a small sacrifice.',
  },
  lost: {title: 'Defeat', icon: 'tombstone', text: 'You were defeated.'},
  over: {title: 'The battle is over'},
  unavailable: {title: 'This battle can\'t be opened'},
  unfinished: {title: 'Ongoing battle'},
  abandon: {title: 'Abandon battle?'},
};

// How a battle ended, that the player is dead, or what to do about an unfinished one: a full screen in the look of the battle. Content goes at the bottom,
// [lead] below the title and the opponent, and [footer] below everything, where it stays visible when the rest has to scroll.
@Component({
  selector: 'app-ending',
  templateUrl: './ending.component.html',
  styleUrls: ['./ending.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class EndingComponent {
  @Input() kind: EndingKind = 'over';
  @Input() opponentIcon: string | undefined; // For a battle that goes on. Same place on every such screen.
  // Of the picture. Small also leaves out the quote, and gives the content below all the height that is left, so a list
  // in it can scroll by itself.
  @Input() size: 'large' | 'medium' | 'small' = 'large';
  @ViewChild('heading') private heading?: ElementRef<HTMLElement>;

  get ending(): EndingText {
    return ENDINGS[this.kind];
  }

  // So a screen reader starts reading here
  focusHeading() {
    this.heading?.nativeElement.focus({preventScroll: true});
  }
}
