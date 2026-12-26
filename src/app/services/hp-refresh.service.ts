import {Injectable, NgZone} from '@angular/core';
import {App} from "@capacitor/app";
import {PluginListenerHandle} from "@capacitor/core";
import {Subscription} from "rxjs";
import {UserService} from "./user.service";
import {MIN_REFRESH_DELAY_MS, nextRefreshDelay} from "./hp-prediction";

// Keeps the active user's HP up to date while a page shows it: asks the server again when a condition is due to
// change it, and when the app comes back to the foreground. Plain regeneration needs no requests (hp-prediction.ts).
@Injectable({
  providedIn: 'root'
})
export class HpRefreshService {
  private session: Subscription | undefined; // Everything to clean up on stop
  private timer: ReturnType<typeof setTimeout> | undefined;
  private failures = 0;

  constructor(private userService: UserService, private ngZone: NgZone) {}

  // Returns the function that stops it. Starting again replaces the previous session, whose stop then does nothing.
  start(): () => void {
    this.stop();
    const session = new Subscription();
    this.session = session;
    this.failures = 0;

    session.add(this.userService.userUpdates$.subscribe(update => {
      this.failures = update === 'received' ? 0 : this.failures + 1;
      this.schedule();
    }));

    const onVisibilityChange = () => {
      if (!document.hidden) this.refreshIfStale();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    session.add(() => document.removeEventListener('visibilitychange', onVisibilityChange));

    // Capacitor calls back outside the Angular zone. If the session has ended by then, add() removes it right away.
    this.listenForResume(() => this.ngZone.run(() => {
      if (!session.closed) this.refreshIfStale();
    }))
      .then(listener => session.add(() => void listener.remove()))
      .catch(error => console.error('Could not listen for app resume', error));

    this.schedule();
    this.refreshIfStale();

    return () => {
      if (this.session === session) this.stop();
    };
  }

  protected listenForResume(callback: () => void): Promise<PluginListenerHandle> {
    return App.addListener('resume', callback);
  }

  private stop() {
    clearTimeout(this.timer);
    this.session?.unsubscribe();
    this.session = undefined;
  }

  private schedule() {
    clearTimeout(this.timer);
    const delay = nextRefreshDelay(this.userService.activeUser?.hp, this.age(), this.failures);
    if (delay === null) return;

    this.timer = setTimeout(() => {
      // In the background there is nobody to show it to. Coming back refreshes.
      if (!document.hidden) this.userService.refresh({joinInFlight: true});
    }, delay);
  }

  // Resume and visibilitychange often come together, so skip it if the user was only just received
  private refreshIfStale() {
    if (this.age() >= MIN_REFRESH_DELAY_MS) this.userService.refresh({joinInFlight: true});
  }

  private age(): number {
    return Date.now() - this.userService.activeUserReceivedAt;
  }
}
