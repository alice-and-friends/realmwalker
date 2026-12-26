import {CUSTOM_ELEMENTS_SCHEMA} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {UserService} from '../../services/user.service';
import {ItemIconComponent} from './item-icon.component';

describe('ItemIconComponent', () => {
  function iconClasses(activeUser: any): DOMTokenList {
    TestBed.configureTestingModule({
      declarations: [ItemIconComponent],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      providers: [{provide: UserService, useValue: {activeUser}}],
    });
    const fixture = TestBed.createComponent(ItemIconComponent);
    fixture.componentInstance.item = {icon: '', rarity: 'epic'} as any;
    fixture.detectChanges();
    return fixture.nativeElement.querySelector('ion-icon').classList;
  }

  it('frames the item by rarity when the player wants that', () => {
    const classes = iconClasses({preferences: {itemFrames: 'Rarity'}});
    expect(classes).toContain('rw-list-item-icon');
    expect(classes).toContain('item-frame');
    expect(classes).toContain('frame-color-epic');
  });

  it('shows no frame otherwise', () => {
    const classes = iconClasses(undefined);
    expect(classes).toContain('rw-list-item-icon');
    expect(classes).not.toContain('item-frame');
  });
});
