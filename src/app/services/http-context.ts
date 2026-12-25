import {HttpContextToken} from "@angular/common/http";

// Set on requests whose caller shows its own errors. RealmwalkerApiInterceptor then shows no toast, and passes on the
// whole HttpErrorResponse (status and body) instead of only its message.
export const CALLER_HANDLES_ERRORS = new HttpContextToken<boolean>(() => false);

// The server refuses to change anything for a dead player. RealmwalkerApiInterceptor has already seen to it that the
// death dialog opens, so the caller only cleans up.
export function isPlayerDead(error: any): boolean {
  return error?.status === 409 && error.error?.error === 'player_dead';
}
