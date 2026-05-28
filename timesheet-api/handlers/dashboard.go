package handlers

import (
	"net/http"
	"sort"
	"time"

	"timesheet-api/models"
	"timesheet-api/store"

	"github.com/gin-gonic/gin"
)

// DashboardHandler handles dashboard aggregation endpoints
type DashboardHandler struct {
	store *store.MockStore
}

// NewDashboardHandler creates a new dashboard handler
func NewDashboardHandler(s *store.MockStore) *DashboardHandler {
	return &DashboardHandler{store: s}
}

// Summary returns aggregated dashboard data
func (h *DashboardHandler) Summary(c *gin.Context) {
	userID, _ := c.Get("user_id")
	role, _ := c.Get("role")

	var entries []models.TimesheetEntry
	if role == "admin" {
		entries = h.store.GetAllTimesheets()
	} else {
		entries = h.store.GetTimesheetsByUserID(userID.(string))
	}

	projects := h.store.GetAllProjects()
	now := time.Now()

	// Calculate start of current week (Monday)
	weekday := now.Weekday()
	if weekday == time.Sunday {
		weekday = 7
	}
	startOfWeek := now.AddDate(0, 0, -int(weekday-time.Monday))
	startOfWeek = time.Date(startOfWeek.Year(), startOfWeek.Month(), startOfWeek.Day(), 0, 0, 0, 0, now.Location())

	// Calculate start of current month
	startOfMonth := time.Date(now.Year(), now.Month(), 1, 0, 0, 0, 0, now.Location())

	var totalHoursWeek, totalHoursMonth float64
	hoursByProject := make(map[string]float64)
	projectNames := make(map[string]string)

	for _, e := range entries {
		date, _ := time.Parse("2006-01-02", e.Date)
		if !date.Before(startOfWeek) {
			totalHoursWeek += e.Hours
		}
		if !date.Before(startOfMonth) {
			totalHoursMonth += e.Hours
		}
		hoursByProject[e.ProjectID] += e.Hours
		if e.ProjectName != "" {
			projectNames[e.ProjectID] = e.ProjectName
		}
	}

	// Build hours by project summary
	var projectSummaries []models.ProjectHoursSummary
	for pid, hours := range hoursByProject {
		name := projectNames[pid]
		if name == "" {
			p := h.store.GetProjectByID(pid)
			if p != nil {
				name = p.Name
			}
		}
		projectSummaries = append(projectSummaries, models.ProjectHoursSummary{
			ProjectID:   pid,
			ProjectName: name,
			TotalHours:  hours,
		})
	}

	// Sort by total hours descending
	sort.Slice(projectSummaries, func(i, j int) bool {
		return projectSummaries[i].TotalHours > projectSummaries[j].TotalHours
	})

	// Get recent entries (last 5)
	sort.Slice(entries, func(i, j int) bool {
		return entries[i].Date > entries[j].Date
	})
	recentEntries := entries
	if len(recentEntries) > 5 {
		recentEntries = recentEntries[:5]
	}

	summary := models.DashboardSummary{
		TotalHoursThisWeek:  totalHoursWeek,
		TotalHoursThisMonth: totalHoursMonth,
		TotalProjects:       len(projects),
		TotalEntries:        len(entries),
		RecentEntries:       recentEntries,
		HoursByProject:      projectSummaries,
	}

	c.JSON(http.StatusOK, summary)
}
