#!/bin/bash

# Скрипт для запуска миграций Goose

set -e

# Загружаем переменные окружения если есть .env файл
if [ -f .env ]; then
    export $(cat .env | xargs)
fi

# Используем значения по умолчанию если не заданы
DB_HOST=${DB_HOST:-localhost}
DB_PORT=${DB_PORT:-5432}
DB_USER=${DB_USER:-postgres}
DB_PASSWORD=${DB_PASSWORD:-postgres}
DB_NAME=${DB_NAME:-habits_bot}

# Строка подключения для Goose
GOOSE_DBSTRING="host=$DB_HOST port=$DB_PORT user=$DB_USER password=$DB_PASSWORD dbname=$DB_NAME sslmode=disable"

echo "Running migrations for database: $DB_NAME"

go run github.com/pressly/goose/v3/cmd/goose@latest \
    -dir migrations \
    postgres "$GOOSE_DBSTRING" \
    up

echo "Migrations completed successfully!"

