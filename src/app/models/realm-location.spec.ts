import {RealmLocation} from "./realm-location";

describe('RealmLocation', () => {
  it('expires at the server\'s time, also when the clock of the phone is wrong', () => {
    const data = {id: '1', type: 'MonsterSpawn', coordinates: {latitude: 0, longitude: 0}, expiresAt: '2026-12-30T18:00:00Z'};
    const threeMinutesFast = 180_000;
    expect(new RealmLocation(data, threeMinutesFast).expiresAt).toEqual(new Date('2026-12-30T18:03:00Z'));
  });
});
