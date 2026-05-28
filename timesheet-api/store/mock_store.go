package store

import (
	"fmt"
	"sync"
	"time"

	"timesheet-api/models"
)

// MockStore provides in-memory data storage
type MockStore struct {
	mu         sync.RWMutex
	users      map[string]*models.User
	projects   map[string]*models.Project
	timesheets map[string]*models.TimesheetEntry
	nextID     int
}

// NewMockStore creates a new store with seed data
func NewMockStore() *MockStore {
	s := &MockStore{
		users:      make(map[string]*models.User),
		projects:   make(map[string]*models.Project),
		timesheets: make(map[string]*models.TimesheetEntry),
		nextID:     100,
	}
	s.seed()
	return s
}

func (s *MockStore) generateID() string {
	s.nextID++
	return fmt.Sprintf("%d", s.nextID)
}

func (s *MockStore) seed() {
	// Seed users (passwords are plaintext for mock - in production use bcrypt)
	s.users["u1"] = &models.User{
		ID:           "u1",
		Email:        "admin@example.com",
		PasswordHash: "password123",
		FullName:     "Admin User",
		Role:         "admin",
	}
	s.users["u2"] = &models.User{
		ID:           "u2",
		Email:        "user@example.com",
		PasswordHash: "password123",
		FullName:     "John Doe",
		Role:         "user",
	}

	// Seed projects
	now := time.Now()
	s.projects["p1"] = &models.Project{
		ID:          "p1",
		Name:        "Website Redesign",
		Description: "Redesign the company website with modern UI/UX",
		Status:      "active",
		CreatedAt:   now.AddDate(0, -2, 0),
		UpdatedAt:   now,
	}
	s.projects["p2"] = &models.Project{
		ID:          "p2",
		Name:        "Mobile App Development",
		Description: "Build a cross-platform mobile application",
		Status:      "active",
		CreatedAt:   now.AddDate(0, -1, 0),
		UpdatedAt:   now,
	}
	s.projects["p3"] = &models.Project{
		ID:          "p3",
		Name:        "API Integration",
		Description: "Integrate third-party payment and analytics APIs",
		Status:      "completed",
		CreatedAt:   now.AddDate(0, -3, 0),
		UpdatedAt:   now.AddDate(0, 0, -5),
	}
	s.projects["p4"] = &models.Project{
		ID:          "p4",
		Name:        "Data Migration",
		Description: "Migrate legacy database to new cloud infrastructure",
		Status:      "inactive",
		CreatedAt:   now.AddDate(0, -4, 0),
		UpdatedAt:   now.AddDate(0, -1, 0),
	}

	// Seed timesheet entries for the past 2 weeks
	entries := []struct {
		userID    string
		projectID string
		activity  string
		daysAgo   int
		hours     float64
		desc      string
		status    string
	}{
		{"u1", "p1", "UI Design", 0, 4.0, "Designed new landing page layout", "submitted"},
		{"u1", "p1", "Frontend Coding", 0, 2.5, "Created responsive navigation menu", "submitted"},
		{"u1", "p2", "React Native Development", 1, 6.0, "Set up React Native project structure", "approved"},
		{"u1", "p3", "API Documentation Review", 1, 2.0, "Reviewed API documentation", "approved"},
		{"u1", "p1", "Frontend Coding", 2, 8.0, "Implemented hero section and animations", "approved"},
		{"u1", "p2", "React Native Development", 3, 5.0, "Built authentication flow screens", "approved"},
		{"u1", "p2", "Push Notifications", 4, 7.0, "Implemented push notification service", "approved"},
		{"u1", "p1", "Responsiveness Testing", 5, 3.5, "Fixed responsive issues on mobile", "approved"},
		{"u1", "p3", "Stripe Gateway Integration", 6, 4.5, "Integrated Stripe payment gateway", "approved"},
		{"u1", "p1", "Frontend Coding", 7, 6.0, "Built product catalog page", "approved"},
		{"u2", "p1", "Frontend Coding", 0, 3.0, "Wrote unit tests for components", "draft"},
		{"u2", "p2", "React Native Development", 1, 5.0, "Implemented user profile screen", "submitted"},
		{"u2", "p3", "OAuth Setup", 2, 4.0, "Set up analytics dashboard", "approved"},
		{"u2", "p1", "Content Writing", 3, 6.0, "Created footer and contact form", "approved"},
		{"u2", "p2", "React Native Development", 5, 7.5, "Built settings page and preferences", "approved"},
	}

	for i, e := range entries {
		id := fmt.Sprintf("t%d", i+1)
		date := now.AddDate(0, 0, -e.daysAgo)
		s.timesheets[id] = &models.TimesheetEntry{
			ID:          id,
			UserID:      e.userID,
			ProjectID:   e.projectID,
			Activity:    e.activity,
			Date:        date.Format("2006-01-02"),
			Hours:       e.hours,
			Description: e.desc,
			Status:      e.status,
			CreatedAt:   date,
			UpdatedAt:   date,
		}
	}
}

// --- User methods ---

// GetUserByEmail finds a user by email
func (s *MockStore) GetUserByEmail(email string) *models.User {
	s.mu.RLock()
	defer s.mu.RUnlock()
	for _, u := range s.users {
		if u.Email == email {
			return u
		}
	}
	return nil
}

// GetUserByID finds a user by ID
func (s *MockStore) GetUserByID(id string) *models.User {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return s.users[id]
}

// --- Project methods ---

// GetAllProjects returns all projects
func (s *MockStore) GetAllProjects() []models.Project {
	s.mu.RLock()
	defer s.mu.RUnlock()
	result := make([]models.Project, 0, len(s.projects))
	for _, p := range s.projects {
		result = append(result, *p)
	}
	return result
}

// GetProjectByID returns a project by ID
func (s *MockStore) GetProjectByID(id string) *models.Project {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return s.projects[id]
}

// CreateProject creates a new project
func (s *MockStore) CreateProject(req models.CreateProjectRequest) *models.Project {
	s.mu.Lock()
	defer s.mu.Unlock()
	id := s.generateID()
	now := time.Now()
	status := req.Status
	if status == "" {
		status = "active"
	}
	p := &models.Project{
		ID:          id,
		Name:        req.Name,
		Description: req.Description,
		Status:      status,
		CreatedAt:   now,
		UpdatedAt:   now,
	}
	s.projects[id] = p
	return p
}

// UpdateProject updates an existing project
func (s *MockStore) UpdateProject(id string, req models.CreateProjectRequest) *models.Project {
	s.mu.Lock()
	defer s.mu.Unlock()
	p, ok := s.projects[id]
	if !ok {
		return nil
	}
	if req.Name != "" {
		p.Name = req.Name
	}
	if req.Description != "" {
		p.Description = req.Description
	}
	if req.Status != "" {
		p.Status = req.Status
	}
	p.UpdatedAt = time.Now()
	return p
}

// DeleteProject removes a project
func (s *MockStore) DeleteProject(id string) bool {
	s.mu.Lock()
	defer s.mu.Unlock()
	if _, ok := s.projects[id]; !ok {
		return false
	}
	delete(s.projects, id)
	return true
}

// --- Timesheet methods ---

// GetTimesheetsByUserID returns all timesheets for a user
func (s *MockStore) GetTimesheetsByUserID(userID string) []models.TimesheetEntry {
	s.mu.RLock()
	defer s.mu.RUnlock()
	result := []models.TimesheetEntry{}
	for _, t := range s.timesheets {
		if t.UserID == userID {
			entry := *t
			// Attach project name
			if p, ok := s.projects[t.ProjectID]; ok {
				entry.ProjectName = p.Name
			}
			result = append(result, entry)
		}
	}
	return result
}

// GetAllTimesheets returns all timesheet entries (admin)
func (s *MockStore) GetAllTimesheets() []models.TimesheetEntry {
	s.mu.RLock()
	defer s.mu.RUnlock()
	result := make([]models.TimesheetEntry, 0, len(s.timesheets))
	for _, t := range s.timesheets {
		entry := *t
		if p, ok := s.projects[t.ProjectID]; ok {
			entry.ProjectName = p.Name
		}
		result = append(result, entry)
	}
	return result
}

// GetTimesheetByID returns a single timesheet entry
func (s *MockStore) GetTimesheetByID(id string) *models.TimesheetEntry {
	s.mu.RLock()
	defer s.mu.RUnlock()
	t := s.timesheets[id]
	if t != nil {
		if p, ok := s.projects[t.ProjectID]; ok {
			t.ProjectName = p.Name
		}
	}
	return t
}

// CreateTimesheet creates a new timesheet entry
func (s *MockStore) CreateTimesheet(userID string, req models.CreateTimesheetRequest) *models.TimesheetEntry {
	s.mu.Lock()
	defer s.mu.Unlock()
	id := s.generateID()
	now := time.Now()
	status := req.Status
	if status == "" {
		status = "draft"
	}
	t := &models.TimesheetEntry{
		ID:          id,
		UserID:      userID,
		ProjectID:   req.ProjectID,
		Activity:    req.Activity,
		Date:        req.Date,
		Hours:       req.Hours,
		Description: req.Description,
		Status:      status,
		CreatedAt:   now,
		UpdatedAt:   now,
	}
	// Attach project name
	if p, ok := s.projects[req.ProjectID]; ok {
		t.ProjectName = p.Name
	}
	s.timesheets[id] = t
	return t
}

// UpdateTimesheet updates an existing timesheet entry
func (s *MockStore) UpdateTimesheet(id string, req models.CreateTimesheetRequest) *models.TimesheetEntry {
	s.mu.Lock()
	defer s.mu.Unlock()
	t, ok := s.timesheets[id]
	if !ok {
		return nil
	}
	if req.ProjectID != "" {
		t.ProjectID = req.ProjectID
	}
	if req.Activity != "" {
		t.Activity = req.Activity
	}
	if req.Date != "" {
		t.Date = req.Date
	}
	if req.Hours > 0 {
		t.Hours = req.Hours
	}
	if req.Description != "" {
		t.Description = req.Description
	}
	if req.Status != "" {
		t.Status = req.Status
	}
	t.UpdatedAt = time.Now()
	// Refresh project name
	if p, ok := s.projects[t.ProjectID]; ok {
		t.ProjectName = p.Name
	}
	return t
}

// DeleteTimesheet removes a timesheet entry
func (s *MockStore) DeleteTimesheet(id string) bool {
	s.mu.Lock()
	defer s.mu.Unlock()
	if _, ok := s.timesheets[id]; !ok {
		return false
	}
	delete(s.timesheets, id)
	return true
}
