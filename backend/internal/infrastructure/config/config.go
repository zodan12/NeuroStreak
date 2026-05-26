package config

import (
	"os"
	"path/filepath"
	"strconv"

	"github.com/joho/godotenv"
)

type Config struct {
	TelegramToken       string
	DBHost              string
	DBPort              string
	DBUser              string
	DBPassword          string
	DBName              string
	HTTPPort            string
	WebAppOrigins       string
	DevSkipTelegramAuth bool
	DevTelegramID       int64
}

func LoadFromEnv() *Config {
	loadEnvFiles()

	devTelegramID, _ := strconv.ParseInt(getEnvOrDefault("DEV_TELEGRAM_ID", "1"), 10, 64)

	return &Config{
		TelegramToken:       os.Getenv("TELEGRAM_BOT_TOKEN"),
		DBHost:              getEnvOrDefault("DB_HOST", "localhost"),
		DBPort:              getEnvOrDefault("DB_PORT", "5434"),
		DBUser:              getEnvOrDefault("DB_USER", "postgres"),
		DBPassword:          getEnvOrDefault("DB_PASSWORD", "postgres"),
		DBName:              getEnvOrDefault("DB_NAME", "habits_bot"),
		HTTPPort:            getEnvOrDefault("HTTP_PORT", "8080"),
		WebAppOrigins:       getEnvOrDefault("WEBAPP_ALLOWED_ORIGINS", "*"),
		DevSkipTelegramAuth: getEnvOrDefault("DEV_SKIP_TG_AUTH", "false") == "true",
		DevTelegramID:       devTelegramID,
	}
}

func loadEnvFiles() {
	_ = godotenv.Load()
	cwd, _ := os.Getwd()
	candidates := []string{
		".env",
		"backend/.env",
		filepath.Join(cwd, ".env"),
		filepath.Join(cwd, "backend", ".env"),
		filepath.Join(cwd, "..", "backend", ".env"),
	}
	seen := make(map[string]struct{})
	for _, p := range candidates {
		if _, ok := seen[p]; ok {
			continue
		}
		seen[p] = struct{}{}
		_ = godotenv.Load(p)
	}
}

func getEnvOrDefault(key, defaultVal string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return defaultVal
}
