import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map } from 'rxjs/operators';
import { environment } from '@env/environment';
import { ApiResponse, PaginatedResponse, Task, Comment, Priority } from '../models';

export interface TaskQuery {
  page?:       number;
  page_size?:  number;
  priority?:   Priority;
  search?:     string;
  assignee_id?: string;
}

@Injectable({ providedIn: 'root' })
export class TaskService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/tasks`;

  create(payload: {
    column_id:    string;
    project_id:   string;
    title:        string;
    description?: string;
    priority?:    Priority;
    assignee_id?: string;
    story_points?: number;
  }) {
    return this.http.post<ApiResponse<Task>>(this.base, payload)
      .pipe(map(r => r.data));
  }

  listByProject(projectId: string, query: TaskQuery = {}) {
    let params = new HttpParams();
    Object.entries(query).forEach(([k, v]) => {
      if (v !== undefined && v !== null) params = params.set(k, String(v));
    });
    return this.http.get<PaginatedResponse<Task>>(
      `${environment.apiUrl}/projects/${projectId}/tasks`,
      { params }
    );
  }

  get(id: string) {
    return this.http.get<ApiResponse<Task>>(`${this.base}/${id}`)
      .pipe(map(r => r.data));
  }

  update(id: string, changes: Partial<Pick<Task, 'title' | 'description' | 'priority' | 'assignee_id' | 'story_points' | 'due_date'>>) {
    return this.http.patch<ApiResponse<Task>>(`${this.base}/${id}`, changes)
      .pipe(map(r => r.data));
  }

  move(id: string, targetColumnId: string, position: number) {
    return this.http.post(`${this.base}/${id}/move`, {
      target_column_id: targetColumnId,
      position,
    });
  }

  delete(id: string) {
    return this.http.delete(`${this.base}/${id}`);
  }

  addComment(taskId: string, content: string) {
    return this.http.post<ApiResponse<Comment>>(`${this.base}/${taskId}/comments`, { content })
      .pipe(map(r => r.data));
  }
}
