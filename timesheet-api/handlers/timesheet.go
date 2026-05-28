package handlers

import (
	"net/http"

	"timesheet-api/models"
	"timesheet-api/store"

	"github.com/gin-gonic/gin"
)

// TimesheetHandler handles timesheet CRUD operations
type TimesheetHandler struct {
	store *store.MockStore
}

// NewTimesheetHandler creates a new timesheet handler
func NewTimesheetHandler(s *store.MockStore) *TimesheetHandler {
	return &TimesheetHandler{store: s}
}

// List returns all timesheet entries for the authenticated user (or all for admin)
func (h *TimesheetHandler) List(c *gin.Context) {
	userID, _ := c.Get("user_id")
	role, _ := c.Get("role")

	var entries []models.TimesheetEntry
	if role == "admin" {
		entries = h.store.GetAllTimesheets()
	} else {
		entries = h.store.GetTimesheetsByUserID(userID.(string))
	}

	c.JSON(http.StatusOK, gin.H{
		"data":  entries,
		"total": len(entries),
	})
}

// Create adds a new timesheet entry
func (h *TimesheetHandler) Create(c *gin.Context) {
	var req models.CreateTimesheetRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request: " + err.Error()})
		return
	}

	// Validate project exists
	project := h.store.GetProjectByID(req.ProjectID)
	if project == nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Project not found"})
		return
	}

	userID, _ := c.Get("user_id")
	entry := h.store.CreateTimesheet(userID.(string), req)

	c.JSON(http.StatusCreated, entry)
}

// Update modifies an existing timesheet entry
func (h *TimesheetHandler) Update(c *gin.Context) {
	id := c.Param("id")

	// Check ownership
	existing := h.store.GetTimesheetByID(id)
	if existing == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Timesheet entry not found"})
		return
	}

	userID, _ := c.Get("user_id")
	role, _ := c.Get("role")
	if existing.UserID != userID.(string) && role != "admin" {
		c.JSON(http.StatusForbidden, gin.H{"error": "Not authorized to update this entry"})
		return
	}

	var req models.CreateTimesheetRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request: " + err.Error()})
		return
	}

	updated := h.store.UpdateTimesheet(id, req)
	if updated == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Timesheet entry not found"})
		return
	}

	c.JSON(http.StatusOK, updated)
}

// Delete removes a timesheet entry
func (h *TimesheetHandler) Delete(c *gin.Context) {
	id := c.Param("id")

	// Check ownership
	existing := h.store.GetTimesheetByID(id)
	if existing == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Timesheet entry not found"})
		return
	}

	userID, _ := c.Get("user_id")
	role, _ := c.Get("role")
	if existing.UserID != userID.(string) && role != "admin" {
		c.JSON(http.StatusForbidden, gin.H{"error": "Not authorized to delete this entry"})
		return
	}

	if !h.store.DeleteTimesheet(id) {
		c.JSON(http.StatusNotFound, gin.H{"error": "Timesheet entry not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Timesheet entry deleted"})
}
