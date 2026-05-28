package main

import (
	"log"
	"time"

	"timesheet-api/config"
	"timesheet-api/handlers"
	"timesheet-api/middleware"
	"timesheet-api/store"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
)

func main() {
	// Load configuration
	cfg := config.Load()

	// Initialize mock data store
	dataStore := store.NewMockStore()

	// Initialize handlers
	authHandler := handlers.NewAuthHandler(dataStore, cfg.JWTSecret)
	timesheetHandler := handlers.NewTimesheetHandler(dataStore)
	projectHandler := handlers.NewProjectHandler(dataStore)
	dashboardHandler := handlers.NewDashboardHandler(dataStore)

	// Setup Gin router
	r := gin.Default()

	// CORS middleware
	r.Use(cors.New(cors.Config{
		AllowOrigins:     []string{cfg.AllowedOrigin},
		AllowMethods:     []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Authorization", "Accept"},
		ExposeHeaders:    []string{"Content-Length"},
		AllowCredentials: true,
		MaxAge:           12 * time.Hour,
	}))

	// Health check
	r.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{"status": "ok", "time": time.Now()})
	})

	// Protected routes (require JWT)
	api := r.Group("/api")
	protected := api.Group("")
	protected.Use(middleware.AuthMiddleware(cfg.JWTSecret))
	{
		// Auth
		protected.GET("/auth/me", authHandler.Me)

		// Timesheets
		protected.GET("/timesheets", timesheetHandler.List)
		protected.POST("/timesheets", timesheetHandler.Create)
		protected.PUT("/timesheets/:id", timesheetHandler.Update)
		protected.DELETE("/timesheets/:id", timesheetHandler.Delete)

		// Projects
		protected.GET("/projects", projectHandler.List)
		protected.GET("/projects/:id", projectHandler.GetByID)
		protected.POST("/projects", projectHandler.Create)
		protected.PUT("/projects/:id", projectHandler.Update)
		protected.DELETE("/projects/:id", projectHandler.Delete)

		// Dashboard
		protected.GET("/dashboard/summary", dashboardHandler.Summary)
	}

	log.Printf("🚀 Timesheet API server starting on %s", cfg.ServerPort)
	log.Printf("📝 Allowed origin: %s", cfg.AllowedOrigin)
	log.Printf("🔐 Pre-seeded users:")
	log.Printf("   admin@example.com / password123 (admin)")
	log.Printf("   user@example.com  / password123 (user)")

	if err := r.Run(cfg.ServerPort); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}
