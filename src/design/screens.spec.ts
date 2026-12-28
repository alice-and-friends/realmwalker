import {TestBed} from '@angular/core/testing';
import {Router, RouterModule} from '@angular/router';
import {AppRoutingModule} from '../app/app-routing.module';
import {CompendiumRoutingModule} from '../app/pages/compendium/compendium-routing.module';
import {KINDS, SCREENS} from './screens';

// So that the map in Storybook doesn't fall behind the game
describe('The screen map', () => {
  const ids = SCREENS.map(screen => screen.id);

  it('has every address of the game, and no others', () => {
    TestBed.configureTestingModule({imports: [AppRoutingModule]});
    const addresses = TestBed.inject(Router).config.filter(route => !route.redirectTo).map(route => route.path!);
    const onTheMap = SCREENS.flatMap(({address}) => address ? [address.split('/')[1]] : []);
    expect(new Set(onTheMap)).toEqual(new Set(addresses.map(path => path.split('/')[0])));
  });

  it('names every page of the compendium', () => {
    TestBed.configureTestingModule({imports: [RouterModule.forRoot([]), CompendiumRoutingModule]});
    const pages = TestBed.inject(Router).config.filter(route => !route.redirectTo).map(route => route.path!);
    const {address} = SCREENS.find(({id}) => id === 'compendium')!;
    expect(new Set(address!.replace('/compendium/', '').split(', '))).toEqual(new Set(pages));
  });

  it('has each screen once, of a kind it explains', () => {
    expect(new Set(ids).size).toBe(ids.length);
    SCREENS.forEach(({id, kind}) => expect(KINDS.map(({id}) => id)).withContext(id).toContain(kind));
  });

  it('only leads to screens it has', () => {
    SCREENS.forEach(({id, leadsTo}) => leadsTo.forEach(({to}) => expect(ids).withContext(id).toContain(to)));
  });

  it('says when no other screen leads to one', () => {
    const reached = new Set(SCREENS.flatMap(({leadsTo}) => leadsTo.map(({to}) => to)));
    const unreached = SCREENS.filter(({id}) => !reached.has(id));
    unreached.forEach(({id, byItself}) => expect(byItself).withContext(id).toBeTruthy());
  });
});
