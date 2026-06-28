import {
  Component, OnInit, OnDestroy, inject, signal, computed
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { Store } from '@ngrx/store';
import { CdkDragDrop, DragDropModule, transferArrayItem, moveItemInArray } from '@angular/cdk/drag-drop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatBadgeModule } from '@angular/material/badge';
import { Subject, takeUntil } from 'rxjs';

import { TaskActions } from '@store/tasks/tasks.actions';
import { selectAllTasks, selectTasksLoading } from '@store/tasks/tasks.selectors';
import { WebSocketService } from '@core/services/websocket.service';
import { ProjectService } from '@core/services/project.service';
import { Board, Column, Task, Project } from '@core/models';
import { PriorityColorPipe } from '@shared/pipes/priority-color.pipe';
import { TimeAgoPipe } from '@shared/pipes/time-ago.pipe';

@Component({
  selector: 'tbp-board',
  standalone: true,
  imports: [
    CommonModule, DragDropModule,
    MatButtonModule, MatIconModule, MatProgressSpinnerModule,
    MatChipsModule, MatTooltipModule, MatBadgeModule,
    PriorityColorPipe, TimeAgoPipe,
  ],
  template: `
    <div class="board-shell">
      <!-- Header -->
      <div class="board-header">
        <h2>{{ board()?.name ?? 'Loading…' }}</h2>
        <div class="board-actions">
          <button mat-stroked-button (click)="addColumn()">
            <mat-icon>add</mat-icon> Add Column
          </button>
        </div>
      </div>

      @if (loading$ | async) {
        <div class="loading-state">
          <mat-spinner diameter="48"></mat-spinner>
        </div>
      } @else {
        <!-- Kanban columns -->
        <div class="columns-scroll">
          @for (col of board()?.columns ?? []; track col.id) {
            <div class="kanban-col">
              <div class="col-header">
                <span class="col-name">{{ col.name }}</span>
                <span class="task-count"
                      [matBadge]="tasksByColumn(col.id).length"
                      matBadgeColor="primary">
                </span>
                @if (col.wip_limit > 0 && tasksByColumn(col.id).length >= col.wip_limit) {
                  <span class="wip-warning" matTooltip="WIP limit reached">⚠️</span>
                }
              </div>

              <!-- CDK drop list — enables drag-and-drop between columns -->
              <div
                cdkDropList
                [id]="col.id"
                [cdkDropListData]="tasksByColumn(col.id)"
                [cdkDropListConnectedTo]="columnIds()"
                (cdkDropListDropped)="onDrop($event, col)"
                class="task-list"
              >
                @for (task of tasksByColumn(col.id); track task.id) {
                  <div cdkDrag class="task-card" [class]="'priority-' + task.priority">
                    <!-- Drag handle -->
                    <div cdkDragHandle class="drag-handle">
                      <mat-icon>drag_indicator</mat-icon>
                    </div>

                    <!-- Card body -->
                    <div class="task-body">
                      <p class="task-title">{{ task.title }}</p>

                      <div class="task-meta">
                        <span class="priority-badge"
                              [style.background]="task.priority | priorityColor">
                          {{ task.priority }}
                        </span>

                        @if (task.story_points) {
                          <span class="story-points" matTooltip="Story points">
                            {{ task.story_points }} SP
                          </span>
                        }
                      </div>

                      <div class="task-footer">
                        @if (task.due_date) {
                          <span class="due-date"
                                [class.overdue]="isPastDue(task.due_date)">
                            📅 {{ task.due_date | date:'MMM d' }}
                          </span>
                        }
                        @if (task.assignee) {
                          <span class="assignee" [matTooltip]="task.assignee.name">
                            {{ task.assignee.name[0].toUpperCase() }}
                          </span>
                        }
                      </div>
                    </div>

                    <!-- Preview while dragging -->
                    <div *cdkDragPlaceholder class="task-card-placeholder"></div>
                  </div>
                }

                <!-- Empty state -->
                @if (tasksByColumn(col.id).length === 0) {
                  <div class="empty-col">Drop tasks here</div>
                }
              </div>

              <button mat-button class="add-task-btn" (click)="addTask(col)">
                <mat-icon>add</mat-icon> Add task
              </button>
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .board-shell { display:flex; flex-direction:column; height:100%; overflow:hidden; }
    .board-header { display:flex; justify-content:space-between; align-items:center; padding:16px 24px; border-bottom:1px solid #e2e8f0; }
    .loading-state { display:flex; justify-content:center; padding:64px; }
    .columns-scroll { display:flex; gap:16px; overflow-x:auto; padding:24px; flex:1; }

    .kanban-col {
      flex-shrink:0; width:300px; background:#f8fafc;
      border-radius:12px; display:flex; flex-direction:column; max-height:100%;
    }
    .col-header { display:flex; align-items:center; gap:8px; padding:12px 16px; font-weight:600; }
    .col-name { flex:1; }
    .wip-warning { cursor:help; }

    .task-list {
      flex:1; overflow-y:auto; padding:8px;
      min-height:60px;
      transition: background 0.2s;
    }
    .task-list.cdk-drop-list-dragging { background:#e0f2fe; }

    .task-card {
      background:#fff; border-radius:8px; margin-bottom:8px;
      padding:12px; box-shadow:0 1px 3px rgba(0,0,0,0.08);
      cursor:grab; display:flex; gap:8px;
      border-left:3px solid transparent;
      transition: box-shadow 0.2s;
    }
    .task-card:hover { box-shadow:0 4px 12px rgba(0,0,0,0.12); }
    .task-card.cdk-drag-animating { transition: transform 250ms; }
    .task-card.priority-critical { border-left-color:#7c3aed; }
    .task-card.priority-high     { border-left-color:#ef4444; }
    .task-card.priority-medium   { border-left-color:#f59e0b; }
    .task-card.priority-low      { border-left-color:#22c55e; }

    .task-card-placeholder {
      height:60px; background:#e2e8f0; border-radius:8px;
      margin-bottom:8px; border:2px dashed #94a3b8;
    }

    .drag-handle { cursor:grab; color:#94a3b8; display:flex; align-items:flex-start; }
    .task-body { flex:1; }
    .task-title { margin:0 0 8px; font-size:14px; font-weight:500; }
    .task-meta { display:flex; gap:6px; align-items:center; margin-bottom:8px; }
    .priority-badge { padding:2px 8px; border-radius:9999px; font-size:11px; color:#fff; font-weight:600; }
    .story-points { font-size:11px; color:#64748b; }
    .task-footer { display:flex; justify-content:space-between; align-items:center; }
    .due-date { font-size:11px; color:#64748b; }
    .due-date.overdue { color:#ef4444; }
    .assignee {
      width:24px; height:24px; border-radius:50%; background:#6366f1;
      color:#fff; font-size:11px; display:flex; align-items:center; justify-content:center;
    }
    .add-task-btn { margin:8px; }
    .empty-col { text-align:center; color:#94a3b8; padding:24px; font-size:13px; }
    .task-count { visibility:hidden; } /* hidden, just used for badge */
  `]
})
export class BoardComponent implements OnInit, OnDestroy {
  private route      = inject(ActivatedRoute);
  private store      = inject(Store);
  private projectSvc = inject(ProjectService);
  private wsSvc      = inject(WebSocketService);
  private destroy$   = new Subject<void>();

  board   = signal<Board | null>(null);
  project = signal<Project | null>(null);

  loading$ = this.store.select(selectTasksLoading);
  tasks$   = this.store.select(selectAllTasks);

  // Memoised map so tasksByColumn() doesn't re-scan on every render
  private taskMap = signal<Record<string, Task[]>>({});

  ngOnInit(): void {
    const projectId = this.route.snapshot.paramMap.get('projectId')!;
    const boardId   = this.route.snapshot.paramMap.get('boardId')!;

    // Load project and board details
    this.projectSvc.get(projectId).subscribe(p => {
      this.project.set(p);
      const b = p.boards?.find(b => b.id === boardId) ?? null;
      this.board.set(b);
    });

    // Hydrate task store
    this.store.dispatch(TaskActions.loadTasks({ projectId }));

    // Index tasks by column whenever the store changes
    this.tasks$.pipe(takeUntil(this.destroy$)).subscribe(tasks => {
      const map: Record<string, Task[]> = {};
      for (const t of tasks) {
        (map[t.column_id] ??= []).push(t);
      }
      this.taskMap.set(map);
    });

    // Join WebSocket room for real-time updates
    this.wsSvc.connect();
    this.wsSvc.joinRoom(projectId);
  }

  ngOnDestroy(): void {
    const projectId = this.route.snapshot.paramMap.get('projectId')!;
    this.wsSvc.leaveRoom(projectId);
    this.destroy$.next();
    this.destroy$.complete();
  }

  tasksByColumn(columnId: string): Task[] {
    return this.taskMap()[columnId] ?? [];
  }

  columnIds(): string[] {
    return this.board()?.columns?.map(c => c.id) ?? [];
  }

  onDrop(event: CdkDragDrop<Task[]>, targetCol: Column): void {
    if (event.previousContainer === event.container) {
      // Same column — reorder
      moveItemInArray(event.container.data, event.previousIndex, event.currentIndex);
    } else {
      // Cross-column move
      transferArrayItem(
        event.previousContainer.data,
        event.container.data,
        event.previousIndex,
        event.currentIndex
      );
    }

    const movedTask = event.container.data[event.currentIndex];
    this.store.dispatch(TaskActions.moveTask({
      taskId:         movedTask.id,
      targetColumnId: targetCol.id,
      position:       event.currentIndex,
    }));
  }

  isPastDue(dueDate: string): boolean {
    return new Date(dueDate) < new Date();
  }

  addTask(col: Column): void {
    // In a real app this opens a dialog (MatDialog) — placeholder
    console.log('Add task to column', col.name);
  }

  addColumn(): void {
    console.log('Add column to board');
  }
}
