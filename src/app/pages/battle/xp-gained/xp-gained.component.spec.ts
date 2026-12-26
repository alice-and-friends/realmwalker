import {ComponentFixture, TestBed} from '@angular/core/testing';
import {XpGainedComponent} from './xp-gained.component';

describe('XpGainedComponent', () => {
  let fixture: ComponentFixture<XpGainedComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({declarations: [XpGainedComponent]});
    fixture = TestBed.createComponent(XpGainedComponent);
  });

  function show(xpGained: number, levelAfter: number, detailed = true) {
    fixture.componentRef.setInput('rewards', {xpGained, levelBefore: 4, levelAfter});
    fixture.componentRef.setInput('detailed', detailed);
    fixture.detectChanges();
    return fixture.nativeElement.textContent.replace(/\s+/g, ' ').trim();
  }

  it('shows the xp and the level', () => {
    expect(show(1_200, 4)).toBe('You gained 1,200 xpLevel 4');
    expect(show(1_200, 5)).toBe('You advanced to level 5.You gained 1,200 xpLevel 5');
    expect(fixture.nativeElement.querySelector('[role=progressbar]')).toBeNull(); // No report
  });

  it('leaves out xp that wasn\'t gained', () => {
    expect(show(0, 4)).toBe('Level 4');
  });

  it('shows only the xp for an old battle', () => {
    expect(show(1_200, 5, false)).toBe('You gained 1,200 xp');
    expect(show(0, 4, false)).toBe('');
  });
});
