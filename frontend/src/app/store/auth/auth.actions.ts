import { createActionGroup, emptyProps, props } from '@ngrx/store';
import { User, TokenPair } from '@core/models';

export const AuthActions = createActionGroup({
  source: 'Auth',
  events: {
    // Login
    'Login':         props<{ email: string; password: string }>(),
    'Login Success': props<{ user: User; tokens: TokenPair }>(),
    'Login Failure': props<{ error: string }>(),

    // Register
    'Register':         props<{ name: string; email: string; password: string }>(),
    'Register Success': props<{ user: User; tokens: TokenPair }>(),
    'Register Failure': props<{ error: string }>(),

    // Logout
    'Logout':         emptyProps(),
    'Logout Success': emptyProps(),

    // Load current user (on app boot)
    'Load Me':         emptyProps(),
    'Load Me Success': props<{ user: User }>(),
    'Load Me Failure': props<{ error: string }>(),
  },
});
