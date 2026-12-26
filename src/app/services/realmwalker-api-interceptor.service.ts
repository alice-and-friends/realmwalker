import { Injectable } from '@angular/core';
import {
  HttpRequest,
  HttpHandler,
  HttpEvent,
  HttpInterceptor, HttpResponse, HttpErrorResponse
} from '@angular/common/http';
import {catchError, from, Observable, of, switchMap, throwError} from 'rxjs';
import { map } from 'rxjs/operators';
import {environment as env} from "../../environments/environment";
import {NotificationService} from "./notification.service";
import {isLoginRejected, UserService} from "./user.service";
import {LocationService} from "./location.service";
import {CALLER_HANDLES_ERRORS, isPlayerDead} from "./http-context";

@Injectable()
export class RealmwalkerApiInterceptor implements HttpInterceptor {

  constructor(private notification: NotificationService, private userService: UserService, public location: LocationService) {}

  requestShouldBeIntercepted(req: HttpRequest<any>) {
    return req.url!.includes(env.realmwalkerApi.host);
  }
  responseShouldBeIntercepted(event: HttpResponse<any>) {
    return event.url!.includes(env.realmwalkerApi.host);
  }

  handleError(errorResponse: HttpErrorResponse) {
    console.error(errorResponse)
    if (errorResponse.error instanceof ErrorEvent) {
      // This is client side error
      this.notification.presentToast(`Error ${errorResponse.message}:`, {error: true});
    } else if (errorResponse.status === 0) {
      // This is a network error
      this.notification.presentToast('Lost connection to server', {error: true});
    } else if (errorResponse.status >= 500) {
      // This is server side error
      this.notification.presentToast(`Error ${errorResponse.status}: ${errorResponse.error.message || errorResponse.statusText}`, {error: true});
    }
    return throwError(() => errorResponse.message);
  }

  hasPosition() {
    return !!this.location.latitude && !!this.location.longitude;
  }

  withGeolocation(req: HttpRequest<any>) {
    if (!this.hasPosition()) {
      console.warn('Interceptor was not able to get location from location service for request', req)
      return req;
    }
    const geoLocation = `${this.location.latitude} ${this.location.longitude}`;
    return req.clone({
      setHeaders: { Geolocation: `${geoLocation}` }
    });
  }

  // API requests wait for the first GPS fix (up to 10 s), unless location permission is known to be denied
  prepareRequest(req: HttpRequest<any>): Observable<HttpRequest<any>> {
    if (!this.requestShouldBeIntercepted(req)) return of(req);
    if (this.hasPosition() || this.location.permissionsOK === false) return of(this.withGeolocation(req));
    return from(this.location.firstFix(10_000)).pipe(map(() => this.withGeolocation(req)));
  }

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const life = this.userService.life;
    return this.prepareRequest(req).pipe(
      switchMap(request => next.handle(request)),
      catchError((error: HttpErrorResponse) => {
        if (this.requestShouldBeIntercepted(req) && isPlayerDead(error)) {
          this.userService.playerDied(error.error.death, life);
        }
        if (this.requestShouldBeIntercepted(req) && isLoginRejected(error)) this.userService.loginRejected(life);
        return req.context.get(CALLER_HANDLES_ERRORS) ? throwError(() => error) : this.handleError(error);
      }),
      map(response => {
        if (response instanceof HttpResponse && this.responseShouldBeIntercepted(response)) {

          // Check for changes in xp or level
          if (response.body && response.body.xpLevelChange) {

            // Update user object
            this.userService.updateXpLevelReport(response.body.xpLevelReport);
          }
        }
        return response;
      }),
    );
  }
}
