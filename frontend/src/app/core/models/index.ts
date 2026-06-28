// ─── Shared enums & types ────────────────────────────────────────────────────

export type UserRole     = 'admin' | 'member';
export type MemberRole   = 'owner' | 'admin' | 'viewer';
export type Priority     = 'low' | 'medium' | 'high' | 'critical';
export type TokenType    = 'access' | 'refresh';

// ─── User ────────────────────────────────────────────────────────────────────

export interface User {
  id:            string;
  name:          string;
  email:         string;
  role:          UserRole;
  avatar_url:    string;
  last_login_at: string | null;
  created_at:    string;
}

// ─── Auth ────────────────────────────────────────────────────────────────────

export interface TokenPair {
  access_token:  string;
  refresh_token: string;
  expires_at:    number; // unix seconds
}

export interface AuthResponse {
  user:   User;
  tokens: TokenPair;
}

// ─── Project ─────────────────────────────────────────────────────────────────

export interface Project {
  id:          string;
  name:        string;
  description: string;
  key:         string;
  color:       string;
  owner_id:    string;
  owner?:      User;
  members?:    ProjectMember[];
  boards?:     Board[];
  created_at:  string;
}

export interface ProjectMember {
  id:         number;
  project_id: string;
  user_id:    string;
  role:       MemberRole;
  joined_at:  string;
  user?:      User;
}

// ─── Board ───────────────────────────────────────────────────────────────────

export interface Board {
  id:          string;
  project_id:  string;
  name:        string;
  description: string;
  position:    number;
  columns?:    Column[];
  created_at:  string;
}

// ─── Column ──────────────────────────────────────────────────────────────────

export interface Column {
  id:        string;
  board_id:  string;
  name:      string;
  position:  number;
  wip_limit: number;
  tasks?:    Task[];
}

// ─── Task ────────────────────────────────────────────────────────────────────

export interface Task {
  id:            string;
  column_id:     string;
  project_id:    string;
  assignee_id:   string | null;
  created_by_id: string;
  title:         string;
  description:   string;
  priority:      Priority;
  position:      number;
  due_date:      string | null;
  story_points:  number;
  labels?:       Label[];
  assignee?:     User;
  created_by?:   User;
  comments?:     Comment[];
  created_at:    string;
  updated_at:    string;
}

// ─── Label ───────────────────────────────────────────────────────────────────

export interface Label {
  id:         string;
  project_id: string;
  name:       string;
  color:      string;
}

// ─── Comment ─────────────────────────────────────────────────────────────────

export interface Comment {
  id:         string;
  task_id:    string;
  user_id:    string;
  content:    string;
  edited:     boolean;
  user?:      User;
  created_at: string;
}

// ─── Paginated API response ───────────────────────────────────────────────────

export interface PaginatedResponse<T> {
  data:        T[];
  total:       number;
  page:        number;
  page_size:   number;
  total_pages: number;
}

export interface ApiResponse<T> {
  data: T;
}

// ─── WebSocket events ─────────────────────────────────────────────────────────

export type WsEventType =
  | 'task.created'
  | 'task.updated'
  | 'task.moved'
  | 'task.deleted'
  | 'task.commented';

export interface WsEvent<T = unknown> {
  event:   WsEventType;
  payload: T;
}
