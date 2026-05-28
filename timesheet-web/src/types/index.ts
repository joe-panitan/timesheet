// TypeScript types for the timesheet application

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: "admin" | "user";
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  status: "active" | "inactive" | "completed";
  created_at: string;
  updated_at: string;
}

export interface CreateProjectRequest {
  name: string;
  description: string;
  status: string;
}

export interface TimesheetEntry {
  id: string;
  user_id: string;
  project_id: string;
  project_name?: string;
  activity: string;
  date: string;
  hours: number;
  description: string;
  status: "draft" | "submitted" | "approved";
  created_at: string;
  updated_at: string;
}

export interface CreateTimesheetRequest {
  project_id: string;
  activity: string;
  date: string;
  hours: number;
  description: string;
  status?: string;
}

export interface DashboardSummary {
  total_hours_this_week: number;
  total_hours_this_month: number;
  total_projects: number;
  total_entries: number;
  recent_entries: TimesheetEntry[];
  hours_by_project: ProjectHoursSummary[];
}

export interface ProjectHoursSummary {
  project_id: string;
  project_name: string;
  total_hours: number;
}

export interface ApiListResponse<T> {
  data: T[];
  total: number;
}
