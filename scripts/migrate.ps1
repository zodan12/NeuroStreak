# Скрипт для запуска миграций Goose на Windows

# Загружаем переменные окружения если есть .env файл
if (Test-Path .env) {
    Get-Content .env | ForEach-Object {
        if ($_ -match '^\s*([^=]+)=(.+)$') {
            $key = $matches[1].Trim()
            $value = $matches[2].Trim()
            [Environment]::SetEnvironmentVariable($key, $value)
        }
    }
}

# Используем значения по умолчанию если не заданы
$DB_HOST = $env:DB_HOST -or "localhost"
$DB_PORT = $env:DB_PORT -or "5432"
$DB_USER = $env:DB_USER -or "postgres"
$DB_PASSWORD = $env:DB_PASSWORD -or "postgres"
$DB_NAME = $env:DB_NAME -or "habits_bot"

# Строка подключения для Goose
$GOOSE_DBSTRING = "host=$DB_HOST port=$DB_PORT user=$DB_USER password=$DB_PASSWORD dbname=$DB_NAME sslmode=disable"

Write-Host "Running migrations for database: $DB_NAME" -ForegroundColor Green

go run github.com/pressly/goose/v3/cmd/goose@latest `
    -dir migrations `
    postgres "$GOOSE_DBSTRING" `
    up

if ($LASTEXITCODE -eq 0) {
    Write-Host "Migrations completed successfully!" -ForegroundColor Green
} else {
    Write-Host "Migration failed with exit code: $LASTEXITCODE" -ForegroundColor Red
    exit $LASTEXITCODE
}

