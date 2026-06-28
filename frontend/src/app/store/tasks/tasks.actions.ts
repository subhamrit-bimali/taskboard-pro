import { createActionGroup, emptyProps, props } from '@ngrx/store';
import { Task, Comment } from '@core/models';

export const TaskActions = createActionGroup({
  source: 'Tasks',
  events: {
    // Load
    'Load Tasks':         props<{ projectId: string }>(),
    'Load Tasks Success': props<{ tasks: Task[] }>(),
    'Load Tasks Failure': props<{ error: string }>(),

    // Create
    'Create Task':         props<{ payload: Partial<Task> }>(),
    'Create Task Success': props<{ task: Task }>(),
    'Create Task Failure': props<{ error: string }>(),

    // Update
    'Update Task':         props<{ id: string; changes: Partial<Task> }>(),
    'Update Task Success': props<{ task: Task }>(),
    'Update Task Failure': props<{ error: string }>(),

    // Move (drag and drop)
    'Move Task':         props<{ taskId: string; targetColumnId: string; position: number }>(),
    'Move Task Success': emptyProps(),
    'Move Task Failure': props<{ error: string }>(),

    // Delete
    'Delete Task':         props<{ id: string }>(),
    'Delete Task Success': props<{ id: string }>(),
    'Delete Task Failure': props<{ error: string }>(),

    // WebSocket events (real-time)
    'Ws Task Created':  props<{ task: Task }>(),
    'Ws Task Updated':  props<{ task: Task }>(),
    'Ws Task Moved':    props<{ taskId: string; targetColumnId: string; position: number }>(),
    'Ws Task Deleted':  props<{ taskId: string }>(),

    // Comments
    'Add Comment Success': props<{ comment: Comment }>(),
  },
});
