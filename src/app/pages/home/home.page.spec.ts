import { ComponentFixture, TestBed } from '@angular/core/testing';
import { IonicModule } from '@ionic/angular';

import { HomePage } from './home.page';

describe('HomePage', () => {
  let component: HomePage;
  let fixture: ComponentFixture<HomePage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [HomePage],
      imports: [IonicModule.forRoot()]
    }).compileComponents();

    fixture = TestBed.createComponent(HomePage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

describe('HomePage and death', () => {
  it('watches for the player\'s death only while the map is in front', () => {
    const stop = jasmine.createSpy('stop');
    const deathService = {watch: jasmine.createSpy('watch').and.returnValue(stop)};
    const none = {} as any;
    const page = new HomePage(none, none, none, none, {loggedIn: true} as any, none, none, none, none, none,
      {start: () => () => {}} as any, none, deathService as any);

    page.ionViewWillEnter();
    expect(deathService.watch).toHaveBeenCalledTimes(1);
    expect(stop).not.toHaveBeenCalled();
    page.ionViewWillLeave();
    expect(stop).toHaveBeenCalledTimes(1);
  });
});
