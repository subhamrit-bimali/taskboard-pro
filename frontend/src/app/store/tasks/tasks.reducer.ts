import { createEntityAdapter, EntityAdapter, EntityState } from '@ngrx/entity';
import { createReducer, on } from '@ngrx/store';
import { Task } from '@core/models';
import { TaskActions } from './tasks.actions';

export interface TasksState extends EntityState<Task> {
  loading: boolean;
  error:   string | null;
  total:   number;
}

// EntityAdapter provides optimised CRUD helpers and memoised selectors
const adapter: EntityAdapter<Task> = createEntityAdapter<Task>({
  selectId:    t => t.id,
  sortComparer: (a, b) => a.position - b.position,
});

const initialState: TasksState = adapter.getInitialState({
  loading: false,
  error:   null,
  total:   0,
});

export const tasksReducer = createReducer(
  initialState,

  // Load
  on(TaskActions.loadTasks,        state => ({ ...state, loading: true, error: null })),
  on(TaskActions.loadTasksSuccess, (state, { tasks }) =>
    adapter.setAll(tasks, { ...state, loading: false, total: tasks.length })),
  on(TaskActions.loadTasksFailure, (state, { error }) => ({ ...state, loading: false, error })),

  // Create
  on(TaskActions.createTaskSuccess, (state, { task }) =>
    adapter.addOne(task, { ...state, total: state.total + 1 })),

  // Update
  on(TaskActions.updateTaskSuccess, (state, { task }) =>
    adapter.upsertOne(task, state)),

  // Delete
  on(TaskActions.deleteTaskSuccess, (state, { id }) =>
    adapter.removeOne(id, { ...state, total: state.total - 1 })),

  // WebSocket — real-time updates from other users
  on(TaskActions.wsTaskCreated, (state, { task }) =>
    adapter.addOne(task, { ...state, total: state.total + 1 })),

  on(TaskActions.wsTaskUpdated, (state, { task }) =>
    adapter.upsertOne(task, state)),

  on(TaskActions.wsTaskDeleted, (state, { taskId }) =>
    adapter.removeOne(taskId, state)),

  on(TaskActions.wsTaskMoved, (state, { taskId, targetColumnId, position }) =>
    adapter.updateOne({ id: taskId, changes: { column_id: targetColumnId, position } }, state)),
);

// Re-export adapter selectors for use in feature selectors
export const { selectAll, selectEntities, selectIds, selectTotal } = adapter.getSelectors();
