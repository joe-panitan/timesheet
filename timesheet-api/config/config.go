package config

import "os"

// Config holds application configuration
type Config struct {
	JWTSecret     string
	ServerPort    string
	AllowedOrigin string
}

// Load returns application config from environment or defaults
func Load() *Config {
	return &Config{
		JWTSecret:     getEnv("JWT_SECRET", "timesheet-super-secret-key-2024"),
		ServerPort:    getEnv("SERVER_PORT", ":8080"),
		AllowedOrigin: getEnv("ALLOWED_ORIGIN", "http://localhost:3000"),
	}
}

func getEnv(key, fallback string) string {
	if val := os.Getenv(key); val != "" {
		return val
	}
	return fallback
}
