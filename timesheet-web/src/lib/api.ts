"use server";

import { getToken } from "./auth";
import type {
  ApiListResponse,
  TimesheetEntry,
  CreateTimesheetRequest,
  Project,
  CreateProjectRequest,
  DashboardSummary,
} from "@/types";

const API_URL = process.env.API_URL || "http://localhost:8080";

async function apiFetch<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = await getToken();
  if (!token) {
    throw new Error("Not authenticated");
  }

  const res = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
    cache: "no-store",
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: "Request failed" }));
    throw new Error(error.error || `API error: ${res.status}`);
  }

  return res.json();
}

// --- Timesheet API ---

export async function getTimesheets(): Promise<ApiListResponse<TimesheetEntry>> {
  return apiFetch<ApiListResponse<TimesheetEntry>>("/api/timesheets");
}

export async function createTimesheet(data: CreateTimesheetRequest): Promise<TimesheetEntry> {
  return apiFetch<TimesheetEntry>("/api/timesheets", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateTimesheet(
  id: string,
  data: Partial<CreateTimesheetRequest>
): Promise<TimesheetEntry> {
  return apiFetch<TimesheetEntry>(`/api/timesheets/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteTimesheet(id: string): Promise<void> {
  await apiFetch(`/api/timesheets/${id}`, { method: "DELETE" });
}

// --- Project API ---

export async function getProjects(): Promise<ApiListResponse<Project>> {
  return apiFetch<ApiListResponse<Project>>("/api/projects");
}

export async function createProject(data: CreateProjectRequest): Promise<Project> {
  return apiFetch<Project>("/api/projects", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateProject(
  id: string,
  data: Partial<CreateProjectRequest>
): Promise<Project> {
  return apiFetch<Project>(`/api/projects/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteProject(id: string): Promise<void> {
  await apiFetch(`/api/projects/${id}`, { method: "DELETE" });
}

// --- Dashboard API ---

export async function getDashboardSummary(): Promise<DashboardSummary> {
  return apiFetch<DashboardSummary>("/api/dashboard/summary");
}
