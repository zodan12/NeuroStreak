# JSON data schema (v1)

Files live next to the executable:

```
Lumora.exe
data/
  meta.json
  user.json
  habits.json
  ...
```

After NSIS install (`currentUser`): `%LOCALAPPDATA%\Lumora\data\`.

## meta.json
```json
{ "version": 1, "created_at": "ISO-8601" }
```

## user.json
```json
{
  "id": 1,
  "first_name": "Пользователь",
  "last_name": "",
  "username": "local",
  "photo_url": "",
  "timezone": "Europe/Moscow",
  "freeze_days": 2
}
```

## habits.json
Array of stored habits (internal shape, not API Habit):
```json
[{
  "id": "uuid",
  "title": "...",
  "description": "",
  "lives": 2,
  "total_days": 66,
  "archived": false,
  "failed": false,
  "recurrence": { "kind": "daily" },
  "widget_config": { "kind": "none" },
  "created_at": "YYYY-MM-DD",
  "last_update_date": "YYYY-MM-DD",
  "history": ["YYYY-MM-DD"],
  "life_evaluations": { "YYYY-MM-DD": true },
  "widget_progress": {
    "YYYY-MM-DD": {
      "current_value": 0,
      "running": false,
      "timer_started_at": null,
      "session_target": null
    }
  }
}]
```

## productivity.json
```json
{ "YYYY-MM-DD": { "score": 7, "wellbeing_score": 4, "mood_score": 3 } }
```

## alerts.json
```json
[{ "id": 1, "habit_id": "...", "title": "...", "message": "...", "read": false }]
```
