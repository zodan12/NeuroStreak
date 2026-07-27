import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_HERO_PHOTO, heroPhotoTransformStyle, type HeroPhotoSettings } from '@/domain/heroPhoto';
import {
  chooseAndImportHeroImage,
  clearHeroImage,
  importHeroImageFromFile,
  loadHeroPhotoSettings,
  saveHeroPhotoLayout,
} from '@/platform/heroImage';
import { runningInTauri } from '@/platform/storage';
import { HeroPhotoEditor } from './HeroPhotoEditor';
import './HeroPhotoCard.css';

const ACCEPT = 'image/png,image/jpeg,image/jpg,image/webp,image/gif,image/bmp,.png,.jpg,.jpeg,.webp,.gif,.bmp';

export function HeroPhotoCard() {
  const [settings, setSettings] = useState<HeroPhotoSettings>(DEFAULT_HERO_PHOTO);
  const [editorOpen, setEditorOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const loaded = await loadHeroPhotoSettings();
        if (!cancelled) setSettings(loaded);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const openPicker = useCallback(async () => {
    if (runningInTauri()) {
      const imageUrl = await chooseAndImportHeroImage();
      if (!imageUrl) return;
      const next = { ...DEFAULT_HERO_PHOTO, imageUrl };
      setSettings(next);
      setEditorOpen(true);
      return;
    }
    fileInputRef.current?.click();
  }, []);

  const handleCardClick = useCallback(() => {
    if (loading) return;
    if (!settings.imageUrl) {
      void openPicker();
      return;
    }
    setEditorOpen(true);
  }, [loading, openPicker, settings.imageUrl]);

  const handleFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const imageUrl = await importHeroImageFromFile(file);
      if (!imageUrl) return;
      const next = { ...DEFAULT_HERO_PHOTO, imageUrl };
      setSettings(next);
      setEditorOpen(true);
    } catch {
      /* ignore read errors */
    }
  }, []);

  const handleSaveLayout = useCallback(
    async (layout: Pick<HeroPhotoSettings, 'positionX' | 'positionY' | 'scale'>) => {
      const next = { ...settings, ...layout };
      setSettings(next);
      await saveHeroPhotoLayout(layout);
      setEditorOpen(false);
    },
    [settings],
  );

  const handleRemove = useCallback(async () => {
    await clearHeroImage();
    setSettings(DEFAULT_HERO_PHOTO);
    setEditorOpen(false);
  }, []);

  const imageStyle = heroPhotoTransformStyle(settings);

  return (
    <>
      <button
        type="button"
        className={`hero-photo ${settings.imageUrl ? 'glass-surface' : 'hero-photo--empty'}`}
        onClick={handleCardClick}
        aria-label={settings.imageUrl ? 'Настроить фото на главном экране' : 'Загрузить фото на главный экран'}
      >
        {settings.imageUrl ? (
          <>
            <img src={settings.imageUrl} alt="" className="hero-photo__image" style={imageStyle} />
            <span className="hero-photo__shade" aria-hidden />
          </>
        ) : (
          <div className="hero-photo__placeholder">
            <span className="hero-photo__plus" aria-hidden>
              +
            </span>
            <span className="hero-photo__hint">Нажми, чтобы загрузить фото</span>
          </div>
        )}
      </button>

      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPT}
        hidden
        onChange={(e) => void handleFileChange(e)}
      />

      <HeroPhotoEditor
        open={editorOpen && !!settings.imageUrl}
        imageUrl={settings.imageUrl}
        initial={settings}
        onClose={() => setEditorOpen(false)}
        onSave={(layout) => void handleSaveLayout(layout)}
        onReplace={() => void openPicker()}
        onRemove={() => void handleRemove()}
      />
    </>
  );
}
