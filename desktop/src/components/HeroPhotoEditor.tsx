import { useCallback, useEffect, useRef, useState } from 'react';
import { CloseIcon } from './Icons';
import { heroPhotoTransformStyle, type HeroPhotoSettings } from '@/domain/heroPhoto';
import './HeroPhotoEditor.css';

interface HeroPhotoEditorProps {
  open: boolean;
  imageUrl: string;
  initial: Pick<HeroPhotoSettings, 'positionX' | 'positionY' | 'scale'>;
  onClose: () => void;
  onSave: (layout: Pick<HeroPhotoSettings, 'positionX' | 'positionY' | 'scale'>) => void;
  onReplace: () => void;
  onRemove: () => void;
}

export function HeroPhotoEditor({
  open,
  imageUrl,
  initial,
  onClose,
  onSave,
  onReplace,
  onRemove,
}: HeroPhotoEditorProps) {
  const [positionX, setPositionX] = useState(initial.positionX);
  const [positionY, setPositionY] = useState(initial.positionY);
  const [scale, setScale] = useState(initial.scale);
  const previewRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ x: number; y: number; px: number; py: number } | null>(null);

  useEffect(() => {
    if (!open) return;
    setPositionX(initial.positionX);
    setPositionY(initial.positionY);
    setScale(initial.scale);
  }, [open, initial.positionX, initial.positionY, initial.scale]);

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      dragRef.current = { x: e.clientX, y: e.clientY, px: positionX, py: positionY };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    [positionX, positionY],
  );

  const onPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const frame = previewRef.current;
    if (!drag || !frame) return;
    const rect = frame.getBoundingClientRect();
    const dx = ((e.clientX - drag.x) / rect.width) * 100;
    const dy = ((e.clientY - drag.y) / rect.height) * 100;
    setPositionX(Math.min(100, Math.max(0, drag.px - dx)));
    setPositionY(Math.min(100, Math.max(0, drag.py - dy)));
  }, []);

  const onPointerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current = null;
    e.currentTarget.releasePointerCapture(e.pointerId);
  }, []);

  if (!open) return null;

  const style = heroPhotoTransformStyle({ positionX, positionY, scale });

  return (
    <div className="hero-editor" role="dialog" aria-modal="true" aria-labelledby="hero-editor-title">
      <button type="button" className="hero-editor__backdrop glass-backdrop" onClick={onClose} aria-label="Закрыть" />
      <div className="hero-editor__sheet glass-modal-sheet glass-sheet-in">
        <span className="glass-edge" aria-hidden />
        <div className="glass-sheet-content hero-editor__content">
          <div className="hero-editor__header">
            <div>
              <h2 id="hero-editor-title" className="hero-editor__title glass-title">
                Настройка фото
              </h2>
              <p className="hero-editor__subtitle">Перетащи изображение и отрегулируй масштаб</p>
            </div>
            <button type="button" className="checklist-modal__close glass-pill" onClick={onClose} aria-label="Закрыть">
              <CloseIcon />
            </button>
          </div>

          <div
            ref={previewRef}
            className="hero-editor__preview glass-surface"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            <img src={imageUrl} alt="" className="hero-editor__preview-image" style={style} draggable={false} />
          </div>

          <div className="hero-editor__controls">
            <label className="hero-editor__label">
              <span>Масштаб</span>
              <span>{scale.toFixed(1)}×</span>
            </label>
            <input
              className="hero-editor__slider"
              type="range"
              min={0.8}
              max={2.5}
              step={0.05}
              value={scale}
              onChange={(e) => setScale(Number(e.target.value))}
            />
          </div>

          <div className="hero-editor__actions">
            <button
              type="button"
              className="hero-editor__btn glass-pill accent-gradient"
              onClick={() => onSave({ positionX, positionY, scale })}
            >
              Сохранить
            </button>
            <button type="button" className="hero-editor__btn glass-pill" onClick={onReplace}>
              Другое фото
            </button>
            <button
              type="button"
              className="hero-editor__btn hero-editor__btn--ghost glass-pill"
              onClick={onRemove}
            >
              Убрать
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
