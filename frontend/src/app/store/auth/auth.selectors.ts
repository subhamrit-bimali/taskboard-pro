import { createFeatureSelector, createSelector } from '@ngrx/store';
import { AuthState } from './auth.reducer';

const selectAuthFeature = createFeatureSelector<AuthState>('auth');

export const selectUser       = createSelector(selectAuthFeature, s => s.user);
export const selectAuthLoading = createSelector(selectAuthFeature, s => s.loading);
export const selectAuthError   = createSelector(selectAuthFeature, s => s.error);
export const selectIsLoggedIn  = createSelector(selectUser, u => u !== null);
export const selectIsAdmin     = createSelector(selectUser, u => u?.role === 'admin');
