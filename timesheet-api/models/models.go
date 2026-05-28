package models

import "time"

// User represents a system user
type User struct {
	ID           string `json:"id"`
	Email        string `json:"email"`
	PasswordHash string `json:"-"`
	FullName     string `json:"full_name"`
	Role         string `json:"role"` // "admin" or "user"
}

// LoginRequest represents login credentials
type LoginRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required"`
}

// LoginResponse contains the JWT token
type LoginResponse struct {
	Token string `json:"token"`
	User  User   `json:"user"`
}

// Project represents a project
type Project struct {
	ID          string    `json:"id"`
	Name        string    `json:"name"`
	Description string    `json:"description"`
	Status      string    `json:"status"` // "active", "inactive", "completed"
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

// CreateProjectRequest for creating a new project
type CreateProjectRequest struct {
	Name        string `json:"name" binding:"required"`
	Description string `json:"description"`
	Status      string `json:"status"`
}

// TimesheetEntry represents a single timesheet entry
type TimesheetEntry struct {
	ID          string    `json:"id"`
	UserID      string    `json:"user_id"`
	ProjectID   string    `json:"project_id"`
	ProjectName string    `json:"project_name,omitempty"`
	Activity    string    `json:"activity"`
	Date        string    `json:"date"` // YYYY-MM-DD
	Hours       float64   `json:"hours"`
	Description string    `json:"description"`
	Status      string    `json:"status"` // "draft", "submitted", "approved"
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

// CreateTimesheetRequest for creating a new timesheet entry
type CreateTimesheetRequest struct {
	ProjectID   string  `json:"project_id" binding:"required"`
	Activity    string  `json:"activity"`
	Date        string  `json:"date" binding:"required"`
	Hours       float64 `json:"hours" binding:"required,gt=0"`
	Description string  `json:"description"`
	Status      string  `json:"status"`
}

// DashboardSummary contains aggregated dashboard data
type DashboardSummary struct {
	TotalHoursThisWeek  float64              `json:"total_hours_this_week"`
	TotalHoursThisMonth float64              `json:"total_hours_this_month"`
	TotalProjects       int                  `json:"total_projects"`
	TotalEntries        int                  `json:"total_entries"`
	RecentEntries       []TimesheetEntry     `json:"recent_entries"`
	HoursByProject      []ProjectHoursSummary `json:"hours_by_project"`
}

// ProjectHoursSummary shows hours per project
type ProjectHoursSummary struct {
	ProjectID   string  `json:"project_id"`
	ProjectName string  `json:"project_name"`
	TotalHours  float64 `json:"total_hours"`
}
