import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Store } from '@ngrx/store';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { selectUser } from '@store/auth/auth.selectors';
import { AuthActions } from '@store/auth/auth.actions';

@Component({
  selector: 'tbp-shell',
  standalone: true,
  imports: [
    CommonModule, RouterModule,
    MatSidenavModule, MatToolbarModule, MatListModule,
    MatIconModule, MatButtonModule, MatMenuModule, MatDividerModule,
  ],
  template: `
    <mat-sidenav-container class="shell">
      <!-- Sidebar -->
      <mat-sidenav mode="side" opened class="sidenav">
        <div class="brand">
          <mat-icon class="brand-icon">task_alt</mat-icon>
          <span class="brand-name">TaskBoard Pro</span>
        </div>

        <mat-nav-list>
          <a mat-list-item routerLink="/dashboard" routerLinkActive="active-link">
            <mat-icon matListItemIcon>dashboard</mat-icon>
            <span matListItemTitle>Dashboard</span>
          </a>
          <a mat-list-item routerLink="/projects" routerLinkActive="active-link">
            <mat-icon matListItemIcon>folder</mat-icon>
            <span matListItemTitle>Projects</span>
          </a>
          <a mat-list-item routerLink="/profile" routerLinkActive="active-link">
            <mat-icon matListItemIcon>person</mat-icon>
            <span matListItemTitle>Profile</span>
          </a>
        </mat-nav-list>

        <div class="sidenav-footer">
          <mat-divider></mat-divider>
          @if (user$ | async; as user) {
            <div class="user-row" [matMenuTriggerFor]="userMenu">
              <div class="avatar">{{ user.name[0].toUpperCase() }}</div>
              <div class="user-info">
                <div class="user-name">{{ user.name }}</div>
                <div class="user-email">{{ user.email }}</div>
              </div>
              <mat-icon>expand_more</mat-icon>
            </div>
          }
          <mat-menu #userMenu="matMenu">
            <a mat-menu-item routerLink="/profile">
              <mat-icon>person</mat-icon> Profile
            </a>
            <mat-divider></mat-divider>
            <button mat-menu-item (click)="logout()">
              <mat-icon>logout</mat-icon> Sign out
            </button>
          </mat-menu>
        </div>
      </mat-sidenav>

      <!-- Main content -->
      <mat-sidenav-content class="main-content">
        <router-outlet></router-outlet>
      </mat-sidenav-content>
    </mat-sidenav-container>
  `,
  styles: [`
    .shell { height: 100vh; }
    .sidenav { width: 240px; display:flex; flex-direction:column; border-right:1px solid #e2e8f0; }
    .brand { display:flex; align-items:center; gap:10px; padding:20px 16px; font-size:18px; font-weight:700; color:#6366f1; }
    .brand-icon { font-size:28px; width:28px; height:28px; }
    .active-link { background:#ede9fe !important; color:#6366f1 !important; border-radius:8px; }
    .sidenav-footer { margin-top:auto; padding:8px; }
    .user-row { display:flex; align-items:center; gap:10px; padding:10px 8px; cursor:pointer; border-radius:8px; }
    .user-row:hover { background:#f1f5f9; }
    .avatar { width:36px; height:36px; border-radius:50%; background:#6366f1; color:#fff; display:flex; align-items:center; justify-content:center; font-weight:700; }
    .user-info { flex:1; overflow:hidden; }
    .user-name { font-size:14px; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .user-email { font-size:11px; color:#64748b; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .main-content { overflow-y:auto; }
  `]
})
export class ShellComponent {
  private store = inject(Store);
  user$ = this.store.select(selectUser);

  logout(): void {
    this.store.dispatch(AuthActions.logout());
  }
}
