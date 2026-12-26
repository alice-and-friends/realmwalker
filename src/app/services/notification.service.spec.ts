import {TestBed} from '@angular/core/testing';
import {ToastController} from '@ionic/angular/lazy';
import {NotificationService} from './notification.service';
import {SoundAsset, SoundService} from './sound.service';

describe('NotificationService', () => {
  let sound: jasmine.SpyObj<SoundService>;
  let toasts: jasmine.SpyObj<ToastController>;
  let toast: jasmine.SpyObj<HTMLIonToastElement>;
  let service: NotificationService;

  beforeEach(() => {
    sound = jasmine.createSpyObj('SoundService', ['playSound']);
    toast = jasmine.createSpyObj('HTMLIonToastElement', ['present']);
    toasts = jasmine.createSpyObj('ToastController', ['create']);
    toasts.create.and.resolveTo(toast);
    TestBed.configureTestingModule({
      providers: [
        {provide: SoundService, useValue: sound},
        {provide: ToastController, useValue: toasts},
      ],
    });
    service = TestBed.inject(NotificationService);
  });

  it('shows a message without a sound', async () => {
    await service.presentToast('Saved');
    expect(toasts.create).toHaveBeenCalledOnceWith({message: 'Saved', duration: 2000, position: 'bottom'});
    expect(toast.present).toHaveBeenCalledTimes(1);
    expect(sound.playSound).not.toHaveBeenCalled();
  });

  it('shows an error in red, with the error sound', async () => {
    await service.presentToast('Failed', {error: true, position: 'top'});
    expect(toasts.create).toHaveBeenCalledOnceWith({message: 'Failed', duration: 3000, position: 'top', color: 'danger'});
    expect(toast.present).toHaveBeenCalledTimes(1);
    expect(sound.playSound).toHaveBeenCalledOnceWith(SoundAsset.Error);
  });
});
