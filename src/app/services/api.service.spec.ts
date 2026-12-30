import {HTTP_INTERCEPTORS, HttpErrorResponse} from "@angular/common/http";
import {HttpClientTestingModule, HttpTestingController} from "@angular/common/http/testing";
import {TestBed} from '@angular/core/testing';
import {environment as env} from "../../environments/environment";
import {PlayerAction} from "../models/player-action";
import {battleData, turnData} from "../pages/battle/battle-test-data";
import {ApiService} from './api.service';
import {isPlayerDead} from "./http-context";
import {LocationService} from "./location.service";
import {NotificationService} from "./notification.service";
import {RealmwalkerApiInterceptor} from "./realmwalker-api-interceptor.service";
import {UserService} from "./user.service";

describe('ApiService', () => {
  let service: ApiService;
  let http: HttpTestingController;
  let userService: any;
  let notifications: jasmine.SpyObj<NotificationService>;
  const url = env.realmwalkerApi.host + '/v1';

  beforeEach(() => {
    spyOn(console, 'error');
    notifications = jasmine.createSpyObj('NotificationService', ['presentToast']);
    userService = {life: 7, playerDied: jasmine.createSpy('playerDied')};
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        {provide: NotificationService, useValue: notifications},
        {provide: UserService, useValue: userService},
        {provide: LocationService, useValue: {latitude: 1, longitude: 2}},
        {provide: HTTP_INTERCEPTORS, useClass: RealmwalkerApiInterceptor, multi: true},
      ],
    });
    service = TestBed.inject(ApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('reads a battle', () => {
    let turn: number | undefined;
    service.getBattle('b').subscribe(battle => turn = battle.turn);
    http.expectOne(`${url}/battles/b`).flush({battle: battleData()});
    expect(turn).toBe(3);
  });

  it('sends a move with its turn and item', () => {
    let texts: string[] = [];
    const action = new PlayerAction({key: 'use_item', name: 'Potion', inventoryItemId: 'i'});
    service.submitBattleAction('b', 3, action).subscribe(({events}) => texts = events.map(({text}) => text));
    const {request} = http.expectOne(`${url}/battles/b/actions`);
    expect(request.method).toBe('POST');
    expect(request.body).toEqual({action_intent: {action_type_key: 'use_item', inventory_item_id: 'i'}, turn: 3});
    service.submitBattleAction('b', 3, action).subscribe(({events}) => texts = events.map(({text}) => text));
    http.match(`${url}/battles/b/actions`).forEach(req => req.flush(turnData()));
    expect(texts).toEqual(['You use Unarmed Strike.', 'One.', 'Two.', 'Three.']);
  });

  it('respawns, and gives errors to the caller whole', () => {
    const answers: any[] = [];
    service.respawn().subscribe(user => answers.push(user.dead));
    const {request} = http.expectOne(`${url}/users/me/respawn`);
    expect(request.method).toBe('POST');
    service.respawn().subscribe({error: error => answers.push(error.status)});
    const [first, second] = http.match(`${url}/users/me/respawn`);
    (second ?? first).flush({error: 'in_battle'}, {status: 409, statusText: 'Conflict'});
    expect(answers).toEqual([409]);
  });

  it('gives battle errors to the caller whole, without a toast', () => {
    const errors: HttpErrorResponse[] = [];
    service.startBattle('d').subscribe({error: error => errors.push(error)});
    http.expectOne(`${url}/battles`).flush({error: 'already_in_battle', battleId: 'b'}, {status: 409, statusText: 'Conflict'});
    service.getBattle('b').subscribe({error: error => errors.push(error)});
    http.expectOne(`${url}/battles/b`).flush({}, {status: 500, statusText: 'Broken'});
    expect(errors.map(({status}) => status)).toEqual([409, 500]);
    expect(errors[0].error.battleId).toBe('b');
    expect(notifications.presentToast).not.toHaveBeenCalled();
  });

  it('reports a dead player from any request, without a toast or success', () => {
    const success = jasmine.createSpy('success');
    const errors: any[] = [];
    const death = {xpLost: 3};
    service.collectRenewableItems('r').subscribe({next: success, error: error => errors.push(error)});
    const collect = http.expectOne(`${url}/renewables/r/collect_all`);
    userService.life = 8; // Respawned since the request
    collect.flush({error: 'player_dead', death}, {status: 409, statusText: 'Conflict'});
    expect(userService.playerDied).toHaveBeenCalledOnceWith(death, 7);

    service.startBattle('d').subscribe({next: success, error: error => errors.push(error)});
    http.expectOne(`${url}/battles`).flush({error: 'player_dead', death: null}, {status: 409, statusText: 'Conflict'});
    expect(userService.playerDied).toHaveBeenCalledWith(null, 8);
    expect(errors.length).toBe(2);
    expect(isPlayerDead(errors[1])).toBeTrue();
    expect(success).not.toHaveBeenCalled();
    expect(notifications.presentToast).not.toHaveBeenCalled();
  });

  it('takes other conflicts for what they are', () => {
    service.startBattle('d').subscribe({error: () => {}});
    http.expectOne(`${url}/battles`).flush({error: 'already_in_battle'}, {status: 409, statusText: 'Conflict'});
    service.collectRenewableItems('r').subscribe({error: () => {}});
    http.expectOne(`${url}/renewables/r/collect_all`).flush(null, {status: 409, statusText: 'Conflict'});
    expect(userService.playerDied).not.toHaveBeenCalled();
  });

  it('still shows a toast for other requests', () => {
    let error: any;
    service.getNpc('n').subscribe({error: e => error = e});
    http.expectOne(`${url}/npcs/n`).flush({}, {status: 500, statusText: 'Broken'});
    expect(typeof error).toBe('string');
    expect(notifications.presentToast).toHaveBeenCalledTimes(1);
  });

  // The screens word a refusal by its status, so the error has to reach them as it is
  it('hands a refused split, combine or sale to its caller with the status', () => {
    const changes: [string, any][] = [
      [`${url}/inventory/split`, service.splitStack('1', 1)],
      [`${url}/inventory/combine`, service.combineStacks('1', '2')],
      [`${url}/npcs/n/trade_offers/t/sell`, service.sellItem({npcId: 'n', tradeOfferId: 't', quantity: 1})],
    ];
    for (const [address, change] of changes) {
      let status: number | undefined;
      change.subscribe({error: (failure: HttpErrorResponse) => status = failure.status});
      http.expectOne(address).flush({error: 'no'}, {status: 422, statusText: 'Unprocessable'});
      expect(status).withContext(address).toBe(422);
    }
  });
});
