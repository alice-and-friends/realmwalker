import {HttpContextToken} from "@angular/common/http";

// Set on requests whose caller shows its own errors. RealmwalkerApiInterceptor then shows no toast, and passes on the
// whole HttpErrorResponse (status and body) instead of only its message.
export const CALLER_HANDLES_ERRORS = new HttpContextToken<boolean>(() => false);
