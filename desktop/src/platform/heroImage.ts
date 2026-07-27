import {
  DEFAULT_HERO_PHOTO,
  type HeroPhotoSettings,
  type StoredHeroPhotoMeta,
} from '@/domain/heroPhoto';
import { readJsonFile, writeJsonFile, runningInTauri } from '@/platform/storage';

const META_FILE = 'hero.json';
const LS_IMAGE_KEY = 'lumora-desktop:hero-image';
const LS_META_KEY = 'lumora-desktop:hero-meta';

async function invoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  const { invoke: tauriInvoke } = await import('@tauri-apps/api/core');
  return tauriInvoke<T>(cmd, args);
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

function metaFromStored(raw: StoredHeroPhotoMeta | null): Pick<HeroPhotoSettings, 'positionX' | 'positionY' | 'scale'> {
  if (!raw) return DEFAULT_HERO_PHOTO;
  return {
    positionX: clamp(raw.position_x, 0, 100),
    positionY: clamp(raw.position_y, 0, 100),
    scale: clamp(raw.scale, 0.5, 3),
  };
}

export async function loadHeroPhotoSettings(): Promise<HeroPhotoSettings> {
  const meta = await readJsonFile<StoredHeroPhotoMeta>(META_FILE);
  const layout = metaFromStored(meta);

  if (runningInTauri()) {
    const imageUrl = (await invoke<string | null>('read_hero_image_data_url')) ?? '';
    return { ...layout, imageUrl };
  }

  const imageUrl = localStorage.getItem(LS_IMAGE_KEY) ?? '';
  const rawMeta = localStorage.getItem(LS_META_KEY);
  const browserMeta = rawMeta ? (JSON.parse(rawMeta) as StoredHeroPhotoMeta) : null;
  return { ...metaFromStored(browserMeta ?? meta), imageUrl };
}

export async function saveHeroPhotoLayout(
  layout: Pick<HeroPhotoSettings, 'positionX' | 'positionY' | 'scale'>,
): Promise<void> {
  const payload: StoredHeroPhotoMeta = {
    position_x: layout.positionX,
    position_y: layout.positionY,
    scale: layout.scale,
  };
  await writeJsonFile(META_FILE, payload);
  if (!runningInTauri()) {
    localStorage.setItem(LS_META_KEY, JSON.stringify(payload));
  }
}

export async function chooseAndImportHeroImage(): Promise<string | null> {
  if (runningInTauri()) {
    const { open } = await import('@tauri-apps/plugin-dialog');
    const selected = await open({
      multiple: false,
      filters: [
        {
          name: 'Изображение',
          extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp'],
        },
      ],
    });
    if (selected == null || Array.isArray(selected)) return null;
    return importHeroImageFromPath(selected);
  }
  return null;
}

export async function importHeroImageFromPath(sourcePath: string): Promise<string> {
  if (runningInTauri()) {
    await invoke<string>('save_hero_image', { sourcePath });
    return (await invoke<string | null>('read_hero_image_data_url')) ?? '';
  }
  return '';
}

export async function importHeroImageFromFile(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error ?? new Error('read failed'));
    reader.readAsDataURL(file);
  });

  if (!runningInTauri()) {
    localStorage.setItem(LS_IMAGE_KEY, dataUrl);
  }
  return dataUrl;
}

export async function clearHeroImage(): Promise<void> {
  if (runningInTauri()) {
    await invoke('remove_hero_image');
  } else {
    localStorage.removeItem(LS_IMAGE_KEY);
    localStorage.removeItem(LS_META_KEY);
  }
  await writeJsonFile(META_FILE, {
    position_x: DEFAULT_HERO_PHOTO.positionX,
    position_y: DEFAULT_HERO_PHOTO.positionY,
    scale: DEFAULT_HERO_PHOTO.scale,
  });
}
