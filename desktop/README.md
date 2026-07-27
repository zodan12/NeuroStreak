# Lumora Desktop

Офлайн Windows-приложение на **Tauri 2**. Все данные хранятся **рядом с `Lumora.exe`** в папке `data/` (JSON). Без HTTP, Docker и Telegram.

После установки (`currentUser`): `%LOCALAPPDATA%\Lumora\` — там и exe, и `data\`.
Портативный запуск: рядом с exe появится `data\`.
Старые данные из `%APPDATA%\Lumora\data\` при первом запуске переносятся автоматически, если локальная `data\` пуста.

## Стек

- Оболочка: Tauri 2 (Rust) → нативное окно + `.exe`
- UI: React 18 + Vite + Zustand (порт `frontend/`)
- Домен: TypeScript (`src/domain`, `src/services`)
- Хранение: JSON через Tauri commands (в браузере — `localStorage`)

## Требования для сборки

- Node.js 20+
- Rust (`rustup`)
- Visual Studio 2022 Build Tools с workload **Desktop development with C++**
- WebView2 (есть в Windows 10/11)

## Разработка

```powershell
cd desktop
npm install
# нужен MSVC в PATH — открой "x64 Native Tools Command Prompt" или:
cmd /c 'call "%ProgramFiles(x86)%\Microsoft Visual Studio\2022\BuildTools\VC\Auxiliary\Build\vcvars64.bat" && npm run tauri:dev'
```

Только UI в браузере (данные в `localStorage`):

```powershell
npm run dev
```

## Сборка

```powershell
.\scripts\build-windows.ps1
```

Или вручную с `vcvars64.bat`, затем `npm run tauri:build`.

Готовые файлы после скрипта: `desktop/release/Lumora.exe` и установщик NSIS.

## Иконки-кандидаты

Варианты ярлыка: `desktop/icon-candidates/`.
