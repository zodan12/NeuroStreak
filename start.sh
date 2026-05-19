#!/bin/bash
# Скрипт для быстрого старта приложения

set -e

echo "=== Habit Bot - Быстрый старт ==="
echo ""

# Шаг 1: Поднять БД
echo "1️⃣ Поднимаем PostgreSQL и выполняем миграции..."
make start

# Шаг 2: Запустить приложение
echo ""
echo "2️⃣ Запускаем приложение..."
echo "Откройте Telegram и отправьте /start в @twoversion_bot"
echo ""
go run main.go

