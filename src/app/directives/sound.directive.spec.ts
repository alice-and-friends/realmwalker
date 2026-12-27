import {Component, CUSTOM_ELEMENTS_SCHEMA} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {SoundAsset, SoundService} from '../services/sound.service';
import {SoundDirective} from './sound.directive';

@Component({
  template: `
    <ion-button id="default"></ion-button>
    <ion-button id="trade" [app-sound]="trade"></ion-button>
    <app-button id="shared"></app-button>
    <ion-button id="silent" [app-sound]="false"></ion-button>
  `,
  standalone: false,
})
class HostComponent {
  trade = SoundAsset.Trade;
}

describe('SoundDirective', () => {
  let sound: jasmine.SpyObj<SoundService>;
  let click: (id: string) => void;

  beforeEach(() => {
    sound = jasmine.createSpyObj('SoundService', ['playSound']);
    TestBed.configureTestingModule({
      declarations: [HostComponent, SoundDirective],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      providers: [{provide: SoundService, useValue: sound}],
    });
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    click = id => fixture.nativeElement.querySelector(`#${id}`).dispatchEvent(new Event('click'));
  });

  it('plays the click sound on a button by default', () => {
    click('default');
    expect(sound.playSound).toHaveBeenCalledOnceWith(SoundAsset.Click);
  });

  it('plays it on the shared button too', () => {
    click('shared');
    expect(sound.playSound).toHaveBeenCalledOnceWith(SoundAsset.Click);
  });

  it('plays another sound when given one', () => {
    click('trade');
    expect(sound.playSound).toHaveBeenCalledOnceWith(SoundAsset.Trade);
  });

  it('stays silent when turned off', () => {
    click('silent');
    expect(sound.playSound).not.toHaveBeenCalled();
  });
});
