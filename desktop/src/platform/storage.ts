/** Persistence: Tauri AppData JSON files, or localStorage fallback in browser. */

const LS_PREFIX = 'lumora-desktop:';

function isTauri(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

async function invoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  const { invoke: tauriInvoke } = await import('@tauri-apps/api/core');
  return tauriInvoke<T>(cmd, args);
}

export async function ensureStorageReady(): Promise<string> {
  if (isTauri()) {
    return invoke<string>('ensure_data_ready');
  }
  return 'localStorage';
}

export async function readJsonFile<T>(name: string): Promise<T | null> {
  if (isTauri()) {
    const raw = await invoke<string | null>('read_data_file', { name });
    if (raw == null || raw === '') return null;
    return JSON.parse(raw) as T;
  }
  const raw = localStorage.getItem(LS_PREFIX + name);
  if (raw == null) return null;
  return JSON.parse(raw) as T;
}

export async function writeJsonFile(name: string, value: unknown): Promise<void> {
  const text = JSON.stringify(value, null, 2);
  if (isTauri()) {
    await invoke('write_data_file', { name, contents: text });
    return;
  }
  localStorage.setItem(LS_PREFIX + name, text);
}

export async function getDataDirPath(): Promise<string> {
  if (isTauri()) {
    return invoke<string>('data_dir_path');
  }
  return 'localStorage';
}

export function runningInTauri(): boolean {
  return isTauri();
}
