# 🎮 КОМАНДЫ И УПРАВЛЕНИЕ

## 📦 Управление БД

```bash
# Поднять PostgreSQL и выполнить миграции
make start

# Откатить миграции
make db-down

# Очистить всё (удалить контейнеры и данные)
make clean

# Остановить контейнер
make stop

# Просмотреть статус контейнера
docker ps
```

## 🏃 Запуск приложения

```bash
# Запустить через go run
go run main.go

# Собрать исполняемый файл
go build

# Запустить из файла
./v2.exe

# Запустить в debug режиме (вывод всех логов)
go run main.go -debug
```

## 🔧 Разработка

```bash
# Загрузить новые зависимости
go mod download

# Очистить кэш модулей
go mod tidy

# Запустить все тесты
go test ./...

# Запустить тесты с покрытием
go test ./... -cover

# Запустить конкретный тест
go test ./internal/application/usecase/daily -v

# Форматировать код
go fmt ./...

# Проверить код на ошибки
go vet ./...

# Сборка для Windows
GOOS=windows GOARCH=amd64 go build -o v2.exe

# Сборка для Linux
GOOS=linux GOARCH=amd64 go build -o v2

# Сборка для macOS
GOOS=darwin GOARCH=amd64 go build -o v2
```

## 🗄️ Работа с БД

```bash
# Подключиться к PostgreSQL
psql -h localhost -p 5434 -U postgres -d habits_bot

# ВНУТРИ psql:

# Посмотреть все таблицы
\dt

# Посмотреть структуру таблицы
\d users
\d habits

# Посмотреть пользователей
SELECT * FROM users;

# Посмотреть привычки
SELECT * FROM habits;

# Посмотреть привычки конкретного пользователя
SELECT * FROM habits WHERE user_id = 1;

# Очистить всё (ОСТОРОЖНО!)
TRUNCATE TABLE habit_history CASCADE;
TRUNCATE TABLE habits CASCADE;
TRUNCATE TABLE pending_checkins CASCADE;
TRUNCATE TABLE users CASCADE;

# Выход из psql
\q
```

## 🐳 Docker команды

```bash
# Поднять контейнер PostgreSQL
docker-compose up -d

# Посмотреть логи PostgreSQL
docker logs habits_bot_db

# Остановить контейнер
docker-compose down

# Удалить контейнер и данные
docker-compose down -v

# Перезагрузить контейнер
docker-compose restart

# Посмотреть статус контейнеров
docker ps

# Посмотреть все контейнеры
docker ps -a

# Войти в контейнер
docker exec -it habits_bot_db bash
```

## 📝 Миграции

```bash
# Просмотреть статус миграций
make db-status

# Накатить все миграции
make db-migrate

# Откатить на одну версию назад
make db-down

# Реинициализировать БД
make db-down && make db-migrate
```

## 🔍 Отладка

```bash
# Просмотреть логи приложения (последние 10 строк)
tail -f logs/app.log

# На Windows (PowerShell)
Get-Content logs/app.log -Tail 10 -Wait

# Запустить с максимальным логированием
DEBUG=1 go run main.go

# Запустить с трассировкой
GODEBUG=gctrace=1 go run main.go

# Profiling CPU
go run -cpuprofile=cpu.prof main.go
go tool pprof cpu.prof

# Profiling Memory
go run -memprofile=mem.prof main.go
go tool pprof mem.prof
```

## 🧪 Тестирование

```bash
# Запустить все тесты
go test ./...

# С подробным выводом
go test ./... -v

# С покрытием
go test ./... -cover

# С HTML отчётом о покрытии
go test ./... -coverprofile=coverage.out
go tool cover -html=coverage.out

# Только быстрые тесты
go test -short ./...

# С race condition проверкой
go test -race ./...

# Бенчмарки
go test -bench=. ./...
```

## 📊 Мониторинг

```bash
# Проверить статус процесса Go
Get-Process go -ErrorAction SilentlyContinue

# Проверить использование памяти
Get-Process go | Select-Object ProcessName, MemoryMB

# Проверить сеть (какие порты слушают)
netstat -ano | findstr 5434
netstat -ano | findstr :5434

# На Linux
lsof -i :5434
```

## 🔄 Continuous Development

```bash
# Автоматический пересборка при изменении файлов
go run -exec upx main.go  # (требует upx)

# Или использовать watch (требует установки)
watch -n 1 'go test ./...'

# Или nodemon-like для Go:
# Установить: go get github.com/cosmtrek/air
# Запустить: air
```

## 📱 Telegram

```bash
# Получить информацию о боте (требует токена)
curl https://api.telegram.org/bot$TOKEN/getMe

# Отправить тестовое сообщение
curl -X POST https://api.telegram.org/bot$TOKEN/sendMessage \
  -d "chat_id=YOUR_ID&text=Test"

# Получить обновления
curl https://api.telegram.org/bot$TOKEN/getUpdates
```

## 🚀 Production

```bash
# Собрать финальный бинарник
go build -ldflags="-s -w" -o v2

# Запустить с systemd (на Linux)
sudo systemctl start habit-bot
sudo systemctl stop habit-bot
sudo systemctl status habit-bot

# Запустить как service (на Windows)
sc create HabitBot binPath="C:\path\to\v2.exe"
sc start HabitBot
sc stop HabitBot
sc delete HabitBot
```

## 📚 Справка

### Основные команды Makefile

```bash
make start       # Старт БД + миграции
make stop        # Остановить БД
make clean       # Полная очистка
make db-migrate  # Накатить миграции
make db-down     # Откатить миграции
make help        # Справка по командам
```

### Переменные окружения

```bash
# .env файл должен содержать:
TELEGRAM_BOT_TOKEN=your_token_here
DB_HOST=localhost
DB_PORT=5434
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=habits_bot
```

### Структура папок

```
v2/
├── main.go              # Точка входа
├── Makefile             # Команды управления
├── docker-compose.yml   # Конфигурация БД
├── .env.example         # Пример конфигурации
├── migrations/          # SQL миграции
├── internal/            # Исходный код
├── docs/                # Диаграммы
├── scripts/             # Вспомогательные скрипты
└── tools/               # Утилиты
```

## 💡 Советы и трюки

### Git

```bash
# Просмотреть историю изменений
git log --oneline -10

# Просмотреть изменения
git diff

# Отменить последний коммит
git reset --soft HEAD~1
```

### Отладка в VSCode

```bash
# Установить delve debugger
go install github.com/go-delve/delve/cmd/dlv@latest

# Запустить с отладчиком
dlv debug ./main.go

# В dlv консоли:
(dlv) break main.main
(dlv) continue
(dlv) next
(dlv) print variableName
```

### Performance Optimization

```bash
# Проверить какие функции съедают CPU
go tool pprof -http=:8080 cpu.prof

# Проверить memory leaks
go tool pprof -http=:8080 mem.prof

# Race condition checker
go test -race ./...
```

## 🔗 Полезные ссылки

- **Go Docs:** https://golang.org/doc/
- **PostgreSQL Docs:** https://www.postgresql.org/docs/
- **Telegram Bot API:** https://core.telegram.org/bots/api
- **Docker Docs:** https://docs.docker.com/

## 📞 Быстрая помощь

Если что-то не работает:

1. Проверьте логи: `go run main.go`
2. Проверьте БД: `psql -h localhost -p 5434 -U postgres -d habits_bot`
3. Проверьте процессы: `Get-Process go`
4. Перезагрузитесь: `make clean && make start`

Больше информации в `DEBUGGING.md`

