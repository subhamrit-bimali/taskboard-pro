import { Routes } from '@angular/router';

export const AUTH_ROUTES: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./login/login.component').then(m => m.LoginComponent),
    title: 'Sign In — TaskBoard Pro',
  },
  {
    path: 'register',
    loadComponent: () => import('./register/register.component').then(m => m.RegisterComponent),
    title: 'Create Account — TaskBoard Pro',
  },
  { path: '', redirectTo: 'login', pathMatch: 'full' },
];
