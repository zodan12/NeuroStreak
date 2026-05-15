# 🚀 Quick Start Guide

## 5-Minute Setup

### 1. Clone & Dependencies
```bash
cd C:\Users\goldo\GolandProjects\v2
go mod download
go mod tidy
```

### 2. Run (In-Memory Mode - No DB Required)
```bash
go run main.go
```

Expected output:
```
INFO: Habit bot backend - starting
INFO: Using in-memory repositories
INFO: Cron scheduler started
```

**You're done!** The bot runs with demo in-memory storage.

---

## Production Setup with PostgreSQL

### 1. Install PostgreSQL

**Windows:**
```powershell
# Using Chocolatey
choco install postgresql

# Or download from https://www.postgresql.org/download/windows/
```

**Linux (Ubuntu):**
```bash
sudo apt-get install postgresql postgresql-contrib
```

**macOS:**
```bash
brew install postgresql
```

### 2. Create Database
```bash
createdb habits_bot
```

Verify:
```bash
psql -l | grep habits_bot
```

### 3. Run Migrations
**Windows PowerShell:**
```powershell
cd scripts
.\migrate.ps1
```

**Linux/Mac:**
```bash
bash scripts/migrate.sh
```

Or manually:
```bash
go run github.com/pressly/goose/v3/cmd/goose@latest \
    -dir migrations \
    postgres "host=localhost port=5432 user=postgres password=postgres dbname=habits_bot sslmode=disable" \
    up
```

### 4. Setup Telegram Bot

1. Open Telegram and find **@BotFather**
2. Send `/newbot`
3. Choose name: `MyHabitBot`
4. Get token: `123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11`

### 5. Set Environment Variables

**Windows PowerShell:**
```powershell
$env:TELEGRAM_BOT_TOKEN = "123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11"
$env:DB_HOST = "localhost"
$env:DB_PORT = "5432"
$env:DB_USER = "postgres"
$env:DB_PASSWORD = "postgres"
$env:DB_NAME = "habits_bot"
```

**Linux/Mac (.bash_profile or .zshrc):**
```bash
export TELEGRAM_BOT_TOKEN="123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11"
export DB_HOST="localhost"
export DB_PORT="5432"
export DB_USER="postgres"
export DB_PASSWORD="postgres"
export DB_NAME="habits_bot"
```

### 6. Build & Run
```bash
go build -o habitbot .
./habitbot
```

Or just:
```bash
go run main.go
```

### 7. Test in Telegram

1. Find your bot (@YourBotHandle)
2. Click **Start**
3. Wait for 9:00 or 20:00 (your timezone)
4. Get notifications! ✅

---

## Project Structure Overview

```
v2/
├── internal/              # Application code
│   ├── domain/            # Business logic (Entities, ValueObjects)
│   ├── application/       # Use Cases (Orchestration)
│   ├── infrastructure/    # Details (DB, Telegram, Config)
│   ├── delivery/          # External handlers (Telegram callbacks)
│   ├── repository/memory/ # In-memory for testing
│   └── pkg/               # Utilities (Log, Errors)
├── migrations/            # SQL migrations (Goose)
├── scripts/               # Helper scripts
├── main.go               # Entry point
├── go.mod, go.sum        # Dependencies
└── Documentation (README, ARCHITECTURE, TESTING)
```

---

## Common Tasks

### View Database Content

```bash
psql -U postgres -d habits_bot

# In psql:
SELECT * FROM users;
SELECT id, title, lives FROM habits;
SELECT * FROM pending_checkins;
\q  # exit
```

### Check Logs

Logs are printed to stdout:
```
INFO: Habit bot backend - starting
INFO: Authorized on account mybot
INFO: Morning usecase executed
WARN: failed to notify user 123: connection timeout
```

### Run Tests

```bash
# In-memory tests
go test ./internal/domain/valueobject/...
go test ./internal/domain/entity/...

# All tests
go test ./...
```

### Build Binary

```bash
go build -o habitbot main.go

# Run it
./habitbot
```

### Debug Mode

Edit `main.go` to add:
```go
import pkglog "v2/internal/pkg/log"
import "github.com/sirupsen/logrus"

func init() {
    pkglog.SetLevel(logrus.DebugLevel)
}
```

---

## Troubleshooting

### "database connection refused"
1. Make sure PostgreSQL is running
2. Check connection string (host, port, user, password)
3. Verify database exists: `createdb habits_bot`

### "telegram bot token not valid"
1. Check token is correct (no spaces)
2. Test with curl:
```bash
curl -X GET https://api.telegram.org/botYOUR_TOKEN/getMe
```

### "port 5432 already in use"
1. Check if PostgreSQL already running on different port
2. Or change DB_PORT env variable

### No messages in Telegram
1. Check bot receives updates: enable in @BotFather `/setprivacy`
2. Verify timezone is correct
3. Check logs for errors
4. Confirm cron scheduler is running (see startup logs)

---

## File Structure Map

| File | Purpose |
|------|---------|
| `main.go` | Entry point, scheduler setup, Telegram listener |
| `internal/domain/entity/user.go` | User entity (ID, TelegramID, Timezone) |
| `internal/domain/entity/habit.go` | Habit entity with business logic |
| `internal/domain/valueobject/lives.go` | Lives logic (restore every 7 days) |
| `internal/application/usecase/daily/send_morning_stats.go` | 9:00 notification |
| `internal/application/usecase/daily/send_evening_checkin.go` | 20:00 poll + callback handler |
| `internal/application/usecase/daily/process_pending.go` | Process missed check-ins (burn life) |
| `internal/infrastructure/database/*.go` | PostgreSQL implementation |
| `internal/infrastructure/telegram/telegram_notifier.go` | Real Telegram API |
| `internal/delivery/telegram/callback_handler.go` | Inline button handler |
| `migrations/*.sql` | Database schema (Goose) |

---

## What Happens At Each Time

### 9:00 AM (User's Local Timezone)
```
Bot sends morning message:
- Habit title
- Progress: X/66 days
- Percentage: Y%
- Lives: ❤️ 2/2 (or 1/2 or 💀 0/2)
- Motivational message
- Lives restored if 7+ days passed
```

### 8:59-20:59 (Waiting)
```
Nothing happens (scheduler checks every minute but no action)
```

### 20:00 (User's Local Timezone)
```
Bot sends poll:
"Did you complete the habit today?"
[✅ Yes] [❌ No]

Creates PendingCheckin record (timeout = 12 hours)
```

### User Clicks Button (Immediately or Later)
```
If "Yes":
  - Mark as completed
  - Add to history
  - Delete pending record

If "No":
  - Burn 1 life
  - Notify user
  - Delete pending record
```

### 32:00 (Next Day at 8:00, if no response)
```
ProcessPendingCheckins runs:
- Finds all PendingCheckin with due_at <= now
- Treats as "No answer" = burn 1 life
- Sends notification
- Deletes pending record
```

### Every 7 Days
```
When RestoreLives() is called:
- If lives < 2 and 7+ days since last update
- Restore 1 life
- Update timestamp
```

### When Lives = 0
```
Progress resets to 0
Percentage shows 0%
Days count shows 0/66
(Habit is "dead" until revived somehow)
```

---

## API for Developers

### Add Custom Notifier

```go
type MyNotifier struct { }

func (m *MyNotifier) SendMorning(userID int64, msg string) error {
    // Your implementation (SMS, email, webhook, etc)
    return nil
}

func (m *MyNotifier) SendEveningCheckIn(userID int64, msg, cb string) error {
    // Your implementation
    return nil
}

// In main.go, replace:
// notifier := &telegram.DummyNotifier{}
// with:
// notifier := &MyNotifier{}
```

### Add Custom Repository

```go
type MyHabitRepository struct { }

func (m *MyHabitRepository) Create(h *entity.Habit) error { ... }
func (m *MyHabitRepository) GetByID(id HabitID) (*entity.Habit, error) { ... }
// ... other methods

// In main.go:
// habitRepo := &MyHabitRepository{}
```

---

## Performance Tips

1. **Database indexes:** Already created in migrations
2. **Connection pooling:** Configured in postgres.go
3. **Caching:** Use in-memory repos for frequently accessed data
4. **Batch operations:** Group pending checkins processing

---

## Security Notes

⚠️ **For Production:**
1. Use environment variables for secrets (never commit tokens)
2. Use `.env` file (add to `.gitignore`)
3. Set database user with limited permissions
4. Use SSL for PostgreSQL connection
5. Set strong database password
6. Run behind firewall/VPN
7. Use HTTPS for any web endpoints
8. Validate all user inputs
9. Log security events
10. Use secrets management tool (Vault, Sealed Secrets, etc.)

---

## Getting Help

1. Check **README.md** for detailed documentation
2. Check **ARCHITECTURE.md** for system design
3. Check **TESTING.md** for test examples
4. Look at code comments in source files
5. Check logs for error messages
6. Ask in Telegram group or create GitHub issue

---

## Next Steps

- [ ] Setup development database
- [ ] Create Telegram bot
- [ ] Run application
- [ ] Test with your Telegram account
- [ ] Review ARCHITECTURE.md for deep understanding
- [ ] Add tests (see TESTING.md)
- [ ] Deploy to server

---

**Happy habit building! 🚀**

