import {HttpContext, HttpErrorResponse, HttpRequest} from "@angular/common/http";
import {throwError} from "rxjs";
import {environment as env} from "../../environments/environment";
import {CALLER_HANDLES_ERRORS} from "./http-context";
import {RealmwalkerApiInterceptor} from "./realmwalker-api-interceptor.service";

describe('RealmwalkerApiInterceptor', () => {
  let userService: { life: number, loginRejected: jasmine.Spy };

  function fail(error: any, url = `${env.realmwalkerApi.host}/v1/home`, callerHandlesErrors = false) {
    userService = {life: 3, loginRejected: jasmine.createSpy('loginRejected')};
    spyOn(console, 'error');
    const interceptor = new RealmwalkerApiInterceptor(
      {presentToast: () => {}} as any, userService as any, {latitude: 1, longitude: 2} as any);
    const context = new HttpContext().set(CALLER_HANDLES_ERRORS, callerHandlesErrors);
    interceptor.intercept(new HttpRequest('GET', url, {context}), {
      handle: () => {
        userService.life++; // Meanwhile
        return throwError(() => typeof error === 'number' ? new HttpErrorResponse({status: error, error: {}}) : error);
      },
    }).subscribe({error: () => {}});
  }

  [false, true].forEach(callerHandlesErrors => {
    it(`reports a refused login, whoever handles the errors (${callerHandlesErrors})`, () => {
      fail(401, undefined, callerHandlesErrors);
      expect(userService.loginRejected).toHaveBeenCalledOnceWith(3);
    });
  });

  it('reports that Auth0 needs a new login', () => {
    fail({error: 'invalid_grant', message: 'Unknown or invalid refresh token.'});
    expect(userService.loginRejected).toHaveBeenCalledOnceWith(3);
  });

  [403, 429, 500, 0, new TypeError('Failed to fetch'), {error: 'timeout'}].forEach(error => {
    it(`does not take other errors for that (${JSON.stringify(error)})`, () => {
      fail(error);
      expect(userService.loginRejected).not.toHaveBeenCalled();
    });
  });

  it('does not take another server for the game server', () => {
    fail(401, 'https://example.com/');
    expect(userService.loginRejected).not.toHaveBeenCalled();
  });
});
