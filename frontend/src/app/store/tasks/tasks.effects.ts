import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { of } from 'rxjs';
import { map, switchMap, mergeMap, catchError, tap } from 'rxjs/operators';
import { TaskService } from '@core/services/task.service';
import { WebSocketService } from '@core/services/websocket.service';
import { TaskActions } from './tasks.actions';
import { WsEvent } from '@core/models';

@Injectable()
export class TaskEffects {
  private actions$ = inject(Actions);
  private taskSvc  = inject(TaskService);
  private wsSvc    = inject(WebSocketService);

  loadTasks$ = createEffect(() =>
    this.actions$.pipe(
      ofType(TaskActions.loadTasks),
      switchMap(({ projectId }) =>
        this.taskSvc.listByProject(projectId).pipe(
          map(res => TaskActions.loadTasksSuccess({ tasks: res.data })),
          catchError(err => of(TaskActions.loadTasksFailure({ error: err.message })))
        )
      )
    )
  );

  createTask$ = createEffect(() =>
    this.actions$.pipe(
      ofType(TaskActions.createTask),
      mergeMap(({ payload }) =>
        this.taskSvc.create(payload as any).pipe(
          map(task => TaskActions.createTaskSuccess({ task })),
          catchError(err => of(TaskActions.createTaskFailure({ error: err.message })))
        )
      )
    )
  );

  updateTask$ = createEffect(() =>
    this.actions$.pipe(
      ofType(TaskActions.updateTask),
      mergeMap(({ id, changes }) =>
        this.taskSvc.update(id, changes as any).pipe(
          map(task => TaskActions.updateTaskSuccess({ task })),
          catchError(err => of(TaskActions.updateTaskFailure({ error: err.message })))
        )
      )
    )
  );

  moveTask$ = createEffect(() =>
    this.actions$.pipe(
      ofType(TaskActions.moveTask),
      mergeMap(({ taskId, targetColumnId, position }) =>
        this.taskSvc.move(taskId, targetColumnId, position).pipe(
          map(() => TaskActions.moveTaskSuccess()),
          catchError(err => of(TaskActions.moveTaskFailure({ error: err.message })))
        )
      )
    )
  );

  deleteTask$ = createEffect(() =>
    this.actions$.pipe(
      ofType(TaskActions.deleteTask),
      mergeMap(({ id }) =>
        this.taskSvc.delete(id).pipe(
          map(() => TaskActions.deleteTaskSuccess({ id })),
          catchError(err => of(TaskActions.deleteTaskFailure({ error: err.message })))
        )
      )
    )
  );

  /** Listen to WebSocket events and translate them into NgRx actions. */
  wsEvents$ = createEffect(() =>
    this.wsSvc.on<any>().pipe(
      map((event: WsEvent) => {
        switch (event.event) {
          case 'task.created':  return TaskActions.wsTaskCreated({ task: event.payload as any });
          case 'task.updated':  return TaskActions.wsTaskUpdated({ task: event.payload as any });
          case 'task.deleted':  return TaskActions.wsTaskDeleted({ taskId: (event.payload as any).task_id });
          case 'task.moved':    return TaskActions.wsTaskMoved({
            taskId:         (event.payload as any).task_id,
            targetColumnId: (event.payload as any).target_column_id,
            position:       (event.payload as any).position,
          });
          default: return { type: '[WS] Unknown' };
        }
      })
    )
  );
}
