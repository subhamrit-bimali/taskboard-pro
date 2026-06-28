import { Routes } from '@angular/router';
import { authGuard, guestGuard } from '@core/guards/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: '/dashboard', pathMatch: 'full' },

  // Auth — lazy-loaded, only accessible when not logged in
  {
    path: 'auth',
    canActivate: [guestGuard],
    loadChildren: () => import('./features/auth/auth.routes').then(m => m.AUTH_ROUTES),
  },

  // Protected shell — all require auth
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./core/components/shell/shell.component').then(m => m.ShellComponent),
    children: [
      {
        path: 'dashboard',
        loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent),
        title: 'Dashboard — TaskBoard Pro',
      },
      {
        path: 'projects/:projectId',
        loadComponent: () => import('./features/projects/project-detail/project-detail.component').then(m => m.ProjectDetailComponent),
        title: 'Project — TaskBoard Pro',
      },
      {
        path: 'projects/:projectId/boards/:boardId',
        loadComponent: () => import('./features/boards/board/board.component').then(m => m.BoardComponent),
        title: 'Board — TaskBoard Pro',
      },
      {
        path: 'profile',
        loadComponent: () => import('./features/profile/profile.component').then(m => m.ProfileComponent),
        title: 'Profile — TaskBoard Pro',
      },
    ],
  },

  { path: '**', redirectTo: '/dashboard' },
];
