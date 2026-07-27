export interface HeroPhotoSettings {
  /** Data URL or empty when no custom image */
  imageUrl: string;
  /** object-position X (0–100) */
  positionX: number;
  /** object-position Y (0–100) */
  positionY: number;
  /** zoom multiplier applied on top of cover */
  scale: number;
}

export const DEFAULT_HERO_PHOTO: HeroPhotoSettings = {
  imageUrl: '',
  positionX: 50,
  positionY: 20,
  scale: 1.2,
};

export interface StoredHeroPhotoMeta {
  position_x: number;
  position_y: number;
  scale: number;
}

export function heroPhotoTransformStyle(settings: Pick<HeroPhotoSettings, 'positionX' | 'positionY' | 'scale'>) {
  return {
    objectFit: 'cover' as const,
    objectPosition: `${settings.positionX}% ${settings.positionY}%`,
    transform: `scale(${settings.scale})`,
    transformOrigin: `${settings.positionX}% ${settings.positionY}%`,
  };
}
