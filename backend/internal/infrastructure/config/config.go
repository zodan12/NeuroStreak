package config

import (
	"os"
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
	_ = godotenv.Load()

	devTelegramID, _ := strconv.ParseInt(getEnvOrDefault("DEV_TELEGRAM_ID", "1"), 10, 64)

	return &Config{
		TelegramToken:       os.Getenv("TELEGRAM_BOT_TOKEN"),
		DBHost:              getEnvOrDefault("DB_HOST", "localhost"),
		DBPort:              getEnvOrDefault("DB_PORT", "5432"),
		DBUser:              getEnvOrDefault("DB_USER", "postgres"),
		DBPassword:          getEnvOrDefault("DB_PASSWORD", "postgres"),
		DBName:              getEnvOrDefault("DB_NAME", "habits_bot"),
		HTTPPort:            getEnvOrDefault("HTTP_PORT", "8080"),
		WebAppOrigins:       getEnvOrDefault("WEBAPP_ALLOWED_ORIGINS", "*"),
		DevSkipTelegramAuth: getEnvOrDefault("DEV_SKIP_TG_AUTH", "false") == "true",
		DevTelegramID:       devTelegramID,
	}
}

func getEnvOrDefault(key, defaultVal string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return defaultVal
}
