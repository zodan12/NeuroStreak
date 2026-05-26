.PHONY: help docker-up docker-down docker-logs db-migrate db-rollback db-status db-seed docker-clean docker-remove-image docker-reset

# Переменные
DOCKER_COMPOSE ?= docker-compose
GOOSE_DIR := migrations
DB_HOST := localhost
DB_PORT := 5434
DB_USER := postgres
DB_PASSWORD := 35833583
DB_NAME := habits_bot
DB_URL := postgres://$(DB_USER):$(DB_PASSWORD)@$(DB_HOST):$(DB_PORT)/$(DB_NAME)?sslmode=disable

# Path to small helper that waits for TCP port
WAITDB_BIN := $(CURDIR)/tools/waitdb/waitdb

# (removed WAIT_DB_CMD) — ожидание готовности БД выполняется прямо в db-migrate рецепте

# Команда ожидания готовности БД (использует контейнерный healthcheck)
ifeq ($(OS),Windows_NT)
	WAIT_DB_CMD = powershell -NoProfile -Command "$$t=0; while ($$t -lt 60) { $$s = docker inspect -f '{{.State.Health.Status}}' habits_bot_db 2>$null; if ($$s -eq 'healthy') { exit 0 } ; Start-Sleep -Seconds 1; $$t++ }; exit 1"
else
	WAIT_DB_CMD = sh -c 'for i in $$(seq 1 60); do s=$$(docker inspect -f "{{.State.Health.Status}}" habits_bot_db 2>/dev/null || true); if [ "$$s" = "healthy" ]; then exit 0; fi; sleep 1; done; exit 1'
endif

help:
	@echo "📚 Available commands:"
	@echo ""
	@echo "Docker Management:"
	@echo "  make docker-up              - Start PostgreSQL container"
	@echo "  make docker-down            - Stop PostgreSQL container"
	@echo "  make docker-logs            - Show container logs"
	@echo "  make docker-clean           - Remove stopped containers"
	@echo "  make docker-remove-image    - Remove PostgreSQL image"
	@echo "  make docker-reset           - Full reset (down + remove containers + remove image)"
	@echo ""
	@echo "Database Migrations:"
	@echo "  make db-migrate             - Run all pending migrations"
	@echo "  make db-rollback            - Rollback last migration"
	@echo "  make db-status              - Show migration status"
	@echo "  make db-seed                - Clear DB and insert dev test data"
	@echo ""
	@echo "Quick Start:"
	@echo "  make start                  - Start DB + run migrations"
	@echo "  make run                    - Run the application"
	@echo ""

# Docker Commands
docker-up:
	@echo "🚀 Starting PostgreSQL container (host port $(DB_PORT))..."
	$(DOCKER_COMPOSE) up -d
	@echo "✅ PostgreSQL container started"
	@echo "   Connection: $(DB_URL)"

docker-down:
	@echo "⏹️  Stopping PostgreSQL container..."
	$(DOCKER_COMPOSE) down

docker-logs:
	@echo "📋 Showing container logs..."
	$(DOCKER_COMPOSE) logs -f postgres

docker-clean:
	@echo "🧹 Cleaning up stopped containers..."
	docker container prune -f

docker-remove-image:
	@echo "🗑️  Removing PostgreSQL image..."
	docker rmi postgres:17-alpine -f || true

docker-reset: docker-down docker-clean docker-remove-image
	@echo "✅ Docker cleanup complete!"

# Database Migration Commands
db-migrate: docker-up
	@echo "⏳ Waiting for database TCP port $(DB_HOST):$(DB_PORT)..."
	@echo "🔨 Building wait helper..."
	@go build -o $(WAITDB_BIN) ./tools/waitdb || true
	@$(WAITDB_BIN) -host $(DB_HOST) -port $(DB_PORT) -timeout 60
	@echo "📥 Running migrations..."
	@go run github.com/pressly/goose/v3/cmd/goose@latest \
		-dir $(GOOSE_DIR) \
		postgres "$(DB_URL)" \
		up
	@echo "✅ Migrations completed!"

db-rollback:
	@echo "⏮️  Rolling back last migration..."
	@go run github.com/pressly/goose/v3/cmd/goose@latest \
		-dir $(GOOSE_DIR) \
		postgres "$(DB_URL)" \
		down
	@echo "✅ Rollback completed!"

db-status:
	@echo "📊 Migration status:"
	@go run github.com/pressly/goose/v3/cmd/goose@latest \
		-dir $(GOOSE_DIR) \
		postgres "$(DB_URL)" \
		status

db-seed:
	@echo "🌱 Seeding dev test data (telegram_id=1)..."
	@docker cp scripts/seed_dev.sql habits_bot_db:/tmp/seed_dev.sql
	@docker exec habits_bot_db psql -U $(DB_USER) -d $(DB_NAME) -v ON_ERROR_STOP=1 -f /tmp/seed_dev.sql
	@echo "✅ Seed complete!"

# Convenience Commands
start: docker-up db-migrate
	@echo ""
	@echo "✅ All set! Database is up and migrations are applied."
	@echo ""
	@echo "Next steps:"
	@echo "  1. Set environment variables:"
	@echo "     export TELEGRAM_BOT_TOKEN=your_token_here"
	@echo "  2. Run the application:"
	@echo "     go run main.go"

run:
	@echo "🚀 Starting Habit Bot..."
	go run main.go

down: docker-down
	@echo "✅ Stopped!"









