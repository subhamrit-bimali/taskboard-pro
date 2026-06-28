import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Store } from '@ngrx/store';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { ProjectService } from '@core/services/project.service';
import { selectUser } from '@store/auth/auth.selectors';
import { selectAllTasks } from '@store/tasks/tasks.selectors';
import { Project, Task } from '@core/models';

@Component({
  selector: 'tbp-dashboard',
  standalone: true,
  imports: [
    CommonModule, RouterModule,
    MatCardModule, MatButtonModule, MatIconModule,
    MatChipsModule, MatDialogModule, MatProgressSpinnerModule,
  ],
  template: `
    <div class="dashboard">
      <!-- Welcome banner -->
      <div class="welcome-banner">
        <div>
          <h1>Good {{ greeting }}, {{ (user$ | async)?.name?.split(' ')[0] }} 👋</h1>
          <p>Here's what's happening across your projects today.</p>
        </div>
        <button mat-flat-button color="primary" (click)="createProject()">
          <mat-icon>add</mat-icon> New Project
        </button>
      </div>

      <!-- Stats row -->
      <div class="stats-row">
        @for (stat of stats(); track stat.label) {
          <mat-card class="stat-card">
            <mat-card-content>
              <div class="stat-value">{{ stat.value }}</div>
              <div class="stat-label">{{ stat.label }}</div>
            </mat-card-content>
          </mat-card>
        }
      </div>

      <!-- Projects grid -->
      <h2 class="section-title">Your Projects</h2>

      @if (loading()) {
        <div class="loading"><mat-spinner diameter="40"></mat-spinner></div>
      } @else if (projects().length === 0) {
        <div class="empty-state">
          <mat-icon class="empty-icon">folder_open</mat-icon>
          <p>You don't have any projects yet.</p>
          <button mat-flat-button color="primary" (click)="createProject()">
            Create your first project
          </button>
        </div>
      } @else {
        <div class="projects-grid">
          @for (p of projects(); track p.id) {
            <mat-card class="project-card" [style.border-top]="'4px solid ' + p.color"
                      [routerLink]="['/projects', p.id]">
              <mat-card-header>
                <div class="project-key" [style.background]="p.color">{{ p.key }}</div>
                <mat-card-title>{{ p.name }}</mat-card-title>
                <mat-card-subtitle>{{ p.description || 'No description' }}</mat-card-subtitle>
              </mat-card-header>
              <mat-card-content>
                <div class="project-meta">
                  <span>
                    <mat-icon class="meta-icon">people</mat-icon>
                    {{ p.members?.length ?? 0 }} members
                  </span>
                  <span>
                    <mat-icon class="meta-icon">dashboard</mat-icon>
                    {{ p.boards?.length ?? 0 }} boards
                  </span>
                </div>
              </mat-card-content>
            </mat-card>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .dashboard { padding:24px; max-width:1400px; margin:0 auto; }
    .welcome-banner { display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:32px; }
    .welcome-banner h1 { margin:0 0 4px; font-size:28px; font-weight:700; }
    .welcome-banner p { margin:0; color:#64748b; }

    .stats-row { display:grid; grid-template-columns:repeat(auto-fit,minmax(140px,1fr)); gap:16px; margin-bottom:32px; }
    .stat-card mat-card-content { padding:16px; text-align:center; }
    .stat-value { font-size:36px; font-weight:700; color:#6366f1; }
    .stat-label { font-size:13px; color:#64748b; margin-top:4px; }

    .section-title { font-size:18px; font-weight:600; margin-bottom:16px; }
    .loading { display:flex; justify-content:center; padding:48px; }

    .empty-state { text-align:center; padding:64px 24px; color:#94a3b8; }
    .empty-icon { font-size:64px; width:64px; height:64px; margin-bottom:16px; }

    .projects-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(280px,1fr)); gap:16px; }
    .project-card { cursor:pointer; transition:box-shadow 0.2s; }
    .project-card:hover { box-shadow:0 8px 24px rgba(0,0,0,0.12); }
    .project-key {
      width:36px; height:36px; border-radius:8px;
      color:#fff; display:flex; align-items:center; justify-content:center;
      font-weight:700; font-size:12px; margin-right:8px;
    }
    .project-meta { display:flex; gap:16px; color:#64748b; font-size:13px; }
    .meta-icon { font-size:16px; width:16px; height:16px; vertical-align:middle; margin-right:4px; }
  `]
})
export class DashboardComponent implements OnInit {
  private store      = inject(Store);
  private projectSvc = inject(ProjectService);

  user$     = this.store.select(selectUser);
  tasks$    = this.store.select(selectAllTasks);

  projects = signal<Project[]>([]);
  loading  = signal(true);

  get greeting(): string {
    const h = new Date().getHours();
    if (h < 12) return 'morning';
    if (h < 17) return 'afternoon';
    return 'evening';
  }

  stats = signal([
    { label: 'Active Projects', value: 0 },
    { label: 'Open Tasks',      value: 0 },
    { label: 'Due This Week',   value: 0 },
    { label: 'Team Members',    value: 0 },
  ]);

  ngOnInit(): void {
    this.projectSvc.list().subscribe({
      next: projects => {
        this.projects.set(projects);
        this.loading.set(false);
        const totalMembers = projects.reduce((s, p) => s + (p.members?.length ?? 0), 0);
        this.stats.set([
          { label: 'Active Projects', value: projects.length },
          { label: 'Open Tasks',      value: 0 },
          { label: 'Due This Week',   value: 0 },
          { label: 'Team Members',    value: totalMembers },
        ]);
      },
      error: () => this.loading.set(false),
    });
  }

  createProject(): void {
    // In a full implementation this opens a MatDialog with a reactive form
    console.log('open create project dialog');
  }
}
