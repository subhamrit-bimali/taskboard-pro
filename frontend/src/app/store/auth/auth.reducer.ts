import { createReducer, on } from '@ngrx/store';
import { User } from '@core/models';
import { AuthActions } from './auth.actions';

export interface AuthState {
  user:    User | null;
  loading: boolean;
  error:   string | null;
}

const initialState: AuthState = {
  user:    null,
  loading: false,
  error:   null,
};

export const authReducer = createReducer(
  initialState,

  // Login
  on(AuthActions.login,         state => ({ ...state, loading: true,  error: null })),
  on(AuthActions.loginSuccess,  (state, { user }) => ({ ...state, user, loading: false })),
  on(AuthActions.loginFailure,  (state, { error }) => ({ ...state, error, loading: false })),

  // Register
  on(AuthActions.register,         state => ({ ...state, loading: true,  error: null })),
  on(AuthActions.registerSuccess,  (state, { user }) => ({ ...state, user, loading: false })),
  on(AuthActions.registerFailure,  (state, { error }) => ({ ...state, error, loading: false })),

  // Logout
  on(AuthActions.logoutSuccess, () => initialState),

  // Load me
  on(AuthActions.loadMe,        state => ({ ...state, loading: true })),
  on(AuthActions.loadMeSuccess, (state, { user }) => ({ ...state, user, loading: false })),
  on(AuthActions.loadMeFailure, state => ({ ...state, loading: false })),
);
