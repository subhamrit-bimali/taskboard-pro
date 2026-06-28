import { createFeatureSelector, createSelector } from '@ngrx/store';
import { TasksState, selectAll, selectEntities } from './tasks.reducer';
import { Priority } from '@core/models';

const selectTasksFeature = createFeatureSelector<TasksState>('tasks');

export const selectAllTasks    = createSelector(selectTasksFeature, selectAll);
export const selectTaskEntities = createSelector(selectTasksFeature, selectEntities);
export const selectTasksLoading = createSelector(selectTasksFeature, s => s.loading);
export const selectTasksError   = createSelector(selectTasksFeature, s => s.error);
export const selectTasksTotal   = createSelector(selectTasksFeature, s => s.total);

/** Tasks grouped by column — avoids N selectors, each component filters locally. */
export const selectTasksByColumn = (columnId: string) =>
  createSelector(selectAllTasks, tasks => tasks.filter(t => t.column_id === columnId));

export const selectTasksByPriority = (priority: Priority) =>
  createSelector(selectAllTasks, tasks => tasks.filter(t => t.priority === priority));

export const selectTaskById = (id: string) =>
  createSelector(selectTaskEntities, entities => entities[id]);

export const selectTasksByAssignee = (userId: string) =>
  createSelector(selectAllTasks, tasks => tasks.filter(t => t.assignee_id === userId));
