import {MapService} from "./map.service";

describe('MapService', () => {
  let service: MapService;
  let map: any;

  beforeEach(() => {
    service = new MapService({} as any);
    map = {
      getContainer: () => ({clientWidth: 390, clientHeight: 844}),
      getCanvas: () => ({style: {width: '390px', height: '844px'}}),
      resize: jasmine.createSpy(),
    };
  });

  it('fits the map to its container only if the size is wrong', () => {
    service.fitToContainer(); // No map yet
    (service as any).map = map;
    service.fitToContainer();
    expect(map.resize).not.toHaveBeenCalled();

    map.getCanvas = () => ({style: {width: '400px', height: '300px'}}); // What Mapbox takes while it's hidden
    service.fitToContainer();
    expect(map.resize).toHaveBeenCalledTimes(1);
  });
});
