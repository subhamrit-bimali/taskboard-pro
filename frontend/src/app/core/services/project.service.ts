import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map } from 'rxjs/operators';
import { environment } from '@env/environment';
import { ApiResponse, PaginatedResponse, Project, ProjectMember, MemberRole, Task } from '../models';

@Injectable({ providedIn: 'root' })
export class ProjectService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/projects`;

  create(name: string, description: string, key: string, color?: string) {
    return this.http.post<ApiResponse<Project>>(this.base, { name, description, key, color })
      .pipe(map(r => r.data));
  }

  list() {
    return this.http.get<ApiResponse<Project[]>>(this.base)
      .pipe(map(r => r.data));
  }

  get(id: string) {
    return this.http.get<ApiResponse<Project>>(`${this.base}/${id}`)
      .pipe(map(r => r.data));
  }

  update(id: string, changes: Partial<Pick<Project, 'name' | 'description' | 'color'>>) {
    return this.http.patch<ApiResponse<Project>>(`${this.base}/${id}`, changes)
      .pipe(map(r => r.data));
  }

  delete(id: string) {
    return this.http.delete(`${this.base}/${id}`);
  }

  inviteMember(projectId: string, userId: string, role: MemberRole) {
    return this.http.post(`${this.base}/${projectId}/members`, { user_id: userId, role });
  }

  removeMember(projectId: string, userId: string) {
    return this.http.delete(`${this.base}/${projectId}/members/${userId}`);
  }
}
