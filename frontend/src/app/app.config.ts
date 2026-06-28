import { ApplicationConfig, isDevMode } from '@angular/core';
import { provideRouter, withPreloading, PreloadAllModules, withComponentInputBinding } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideStore } from '@ngrx/store';
import { provideEffects } from '@ngrx/effects';
import { provideStoreDevtools } from '@ngrx/store-devtools';
import { provideRouterStore } from '@ngrx/router-store';

import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { errorInterceptor } from './core/interceptors/error.interceptor';
import { authReducer } from './store/auth/auth.reducer';
import { tasksReducer } from './store/tasks/tasks.reducer';
import { AuthEffects } from './store/auth/auth.effects';
import { TaskEffects } from './store/tasks/tasks.effects';

export const appConfig: ApplicationConfig = {
  providers: [
    // Router with preloading and input binding (for route params as @Input)
    provideRouter(
      routes,
      withPreloading(PreloadAllModules),
      withComponentInputBinding()
    ),

    // HTTP with functional interceptors
    provideHttpClient(
      withInterceptors([authInterceptor, errorInterceptor])
    ),

    // Angular Material animations
    provideAnimationsAsync(),

    // NgRx store
    provideStore({
      auth:  authReducer,
      tasks: tasksReducer,
    }),

    // NgRx effects
    provideEffects([AuthEffects, TaskEffects]),

    // Redux DevTools (dev only)
    provideStoreDevtools({
      maxAge:   25,
      logOnly:  !isDevMode(),
      autoPause: true,
    }),

    // Router store integration (syncs router state into NgRx)
    provideRouterStore(),
  ],
};
