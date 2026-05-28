package handlers

import (
	"net/http"

	"timesheet-api/models"
	"timesheet-api/store"

	"github.com/gin-gonic/gin"
)

// ProjectHandler handles project CRUD operations
type ProjectHandler struct {
	store *store.MockStore
}

// NewProjectHandler creates a new project handler
func NewProjectHandler(s *store.MockStore) *ProjectHandler {
	return &ProjectHandler{store: s}
}

// List returns all projects
func (h *ProjectHandler) List(c *gin.Context) {
	projects := h.store.GetAllProjects()
	c.JSON(http.StatusOK, gin.H{
		"data":  projects,
		"total": len(projects),
	})
}

// GetByID returns a single project
func (h *ProjectHandler) GetByID(c *gin.Context) {
	id := c.Param("id")
	project := h.store.GetProjectByID(id)
	if project == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Project not found"})
		return
	}
	c.JSON(http.StatusOK, project)
}

// Create adds a new project
func (h *ProjectHandler) Create(c *gin.Context) {
	var req models.CreateProjectRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request: " + err.Error()})
		return
	}

	project := h.store.CreateProject(req)
	c.JSON(http.StatusCreated, project)
}

// Update modifies an existing project
func (h *ProjectHandler) Update(c *gin.Context) {
	id := c.Param("id")

	var req models.CreateProjectRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request: " + err.Error()})
		return
	}

	project := h.store.UpdateProject(id, req)
	if project == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Project not found"})
		return
	}

	c.JSON(http.StatusOK, project)
}

// Delete removes a project
func (h *ProjectHandler) Delete(c *gin.Context) {
	id := c.Param("id")
	if !h.store.DeleteProject(id) {
		c.JSON(http.StatusNotFound, gin.H{"error": "Project not found"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Project deleted"})
}
