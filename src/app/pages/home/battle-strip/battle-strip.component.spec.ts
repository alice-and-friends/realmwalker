import {CUSTOM_ELEMENTS_SCHEMA} from "@angular/core";
import {TestBed} from "@angular/core/testing";
import {RouterModule} from "@angular/router";
import {ActiveBattle} from "../../../models/user";
import {BattleStripComponent} from "./battle-strip.component";

describe('BattleStripComponent', () => {
  function show(battle: Partial<ActiveBattle>): HTMLElement {
    TestBed.configureTestingModule({
      imports: [RouterModule.forRoot([])],
      declarations: [BattleStripComponent],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    });
    const fixture = TestBed.createComponent(BattleStripComponent);
    fixture.componentRef.setInput('battle', {id: 6, opponentType: 'monsterSpawn', opponentId: 'd', opponentName: 'Troll', ...battle});
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  const cases: [Partial<ActiveBattle>, string][] = [
    [{}, 'You are fighting a Troll'],
    [{opponentName: 'Ancient Dragon'}, 'You are fighting an Ancient Dragon'],
    [{opponentName: 'Unicorn'}, 'You are fighting a Unicorn'],
    [{opponentName: 'Undead Knight'}, 'You are fighting an Undead Knight'],
    [{opponentType: 'user', opponentName: 'Alice'}, 'You are fighting Alice'],
    [{opponentName: null}, 'You are in a battle'],
  ];
  cases.forEach(([battle, title]) => {
    it(`says "${title}" and leads to the battle`, () => {
      const element = show(battle);
      expect(element.querySelector('.title')!.textContent).toBe(title);
      expect(element.querySelector('a')!.getAttribute('href')).toBe('/battle/6');
    });
  });
});
