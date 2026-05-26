import { useEffect, useId, useMemo, useRef } from 'react';
import './NeonWavyProgressBar.css';

/**
 * NeonWavyProgressBar — бесшовный волновой прогресс-бар.
 *
 * Архитектура для seamless loop:
 *  - В SVG нарисованы 2 идентичные копии «тайла» (одного полного периода).
 *  - JS RAF непрерывно пишет transform в PX (без CSS animation, без %).
 *  - Прогресс маскируется простым overlay'ем (background-color), а не
 *    clip-path — это сохраняет GPU compositing для дочерних слоёв
 *    (clip-path/mask на родителе сбрасывает аппаратное ускорение и
 *    создаёт визуальный «шов» при петле).
 */

interface NeonWavyProgressBarProps {
  /** 0..100 */
  progress: number;
  /** CSS height */
  height?: string;
  /** Дополнительный класс */
  className?: string;
  /** Показать подпись «NN%» по центру бара */
  showPercentage?: boolean;
  /** Цвет, которым «закрашиваются» правая (непройденная) часть и края */
  edgeFadeColor?: string;
  /** Показать шкалу делений под баром (0% / 25% / 50% / 75% / 100%) */
  showTicks?: boolean;
}

const VIEW_H = 200;

interface LayerSpec {
  phase: number;
  baseline: number;
  amp: number;
  wl: number;
  /** RGB без alpha — alpha управляется отдельно (см. opacity) */
  color: string;
  /** 0..1 — прозрачность всего слоя */
  alpha: number;
  /** true — заливка вертикальным градиентом */
  gradient?: boolean;
}

function tileWidth(wl: number, refW = 800): number {
  const n = Math.max(2, Math.round(refW / wl));
  return n * wl;
}

/**
 * Path рисуется как 2 копии подряд (0..2*tileW). Идеально совпадающие
 * концы гарантируются тем, что tileW кратно wl, а количество точек делит
 * 2*tileW нацело.
 */
function buildTiledWavePath(
  phase: number,
  baselineRatio: number,
  amplitude: number,
  wavelength: number,
  tileW: number,
): string {
  const baseline = VIEW_H * baselineRatio;
  const totalW = tileW * 2;
  const segments = Math.max(40, Math.round((totalW / wavelength) * 24));
  let d = `M 0 ${VIEW_H} L 0 ${baseline.toFixed(2)}`;
  for (let i = 0; i <= segments; i++) {
    const x = (i * totalW) / segments;
    const y =
      baseline +
      Math.sin((x / wavelength) * Math.PI * 2 + phase) * amplitude +
      Math.sin((x / (wavelength * 0.5)) * Math.PI * 2 + phase * 1.3) * amplitude * 0.3;
    d += ` L ${x.toFixed(2)} ${y.toFixed(2)}`;
  }
  d += ` L ${totalW} ${VIEW_H} Z`;
  return d;
}

export default function NeonWavyProgressBar({
  progress,
  height = '80px',
  className,
  showPercentage = true,
  edgeFadeColor,
  showTicks = false,
}: NeonWavyProgressBarProps) {
  const uid = useId().replace(/:/g, '');
  const gradId = `nwp-grad-${uid}`;
  const clamped = Math.max(0, Math.min(100, progress));

  /**
   * Все слои движутся с одной скоростью (один dur) → одинаковая precision
   * sub-pixel rendering, ни один слой не «отстаёт».
   * Прозрачность убывает в глубину: задние слои сильно прозрачнее.
   */
  const layers = useMemo<LayerSpec[]>(
    () => [
      { phase: 0.0, baseline: 0.42, amp: 16, wl: 180, color: 'rgb(160, 55, 0)', alpha: 0.22 },
      { phase: 1.2, baseline: 0.48, amp: 18, wl: 200, color: 'rgb(210, 80, 0)', alpha: 0.42 },
      { phase: 2.5, baseline: 0.56, amp: 22, wl: 220, color: 'rgb(245, 120, 10)', alpha: 0.7 },
      { phase: 0.6, baseline: 0.66, amp: 24, wl: 240, color: '', alpha: 1, gradient: true },
    ],
    [],
  );

  const DUR_SEC = 12;

  const tiles = useMemo(
    () =>
      layers.map((l) => {
        const tile = tileWidth(l.wl);
        return {
          ...l,
          tile,
          path: buildTiledWavePath(l.phase, l.baseline, l.amp, l.wl, tile),
        };
      }),
    [layers],
  );

  const wavesRef = useRef<HTMLDivElement | null>(null);
  const layerRefs = useRef<(HTMLDivElement | null)[]>([]);

  /**
   * Сдвиг считается в ПИКСЕЛЯХ контейнера (а не в %), чтобы избежать
   * подводных камней округления процентов → пикселей на разных DPR.
   * SVG имеет ширину 200% контейнера, sдвиг на containerWidth = одна копия
   * тайла. Когда t переходит с 0.999 на 0, отображаемая картинка
   * остаётся идентичной (копия 1 == копия 2) → шва нет.
   */
  useEffect(() => {
    let raf = 0;
    let start = performance.now();
    let pausedAt = 0;

    const measureWidth = () => wavesRef.current?.clientWidth ?? 0;

    const tick = (now: number) => {
      const elapsed = (now - start) / 1000;
      const w = measureWidth();
      const t = (elapsed / DUR_SEC) % 1;
      // Движение слева направо: SVG сдвигается с -w к 0, видимая часть
      // «перематывается» вправо. На стыках копия 1 == копия 2 → seamless.
      const shiftPx = (-w * (1 - t)).toFixed(3);
      for (let i = 0; i < layerRefs.current.length; i++) {
        const el = layerRefs.current[i];
        if (!el) continue;
        el.style.transform = `translate3d(${shiftPx}px, 0, 0)`;
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        start = performance.now() - pausedAt;
      } else {
        pausedAt = performance.now() - start;
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const cssVars: React.CSSProperties = {
    height,
    ['--nwp-fill' as never]: `${clamped}%`,
  };
  if (edgeFadeColor) {
    (cssVars as Record<string, string>)['--nwp-edge'] = edgeFadeColor;
  }

  return (
    <div className={`nwp-wrap ${className ?? ''}`.trim()}>
      <div
        className="nwp"
        style={cssVars}
        role="progressbar"
        aria-valuenow={Math.round(clamped)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className="nwp__waves" ref={wavesRef}>
          <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
            <defs>
              <linearGradient id={gradId} x1="0" y1="1" x2="0" y2="0">
                <stop offset="0%" stopColor="#FF5E00" />
                <stop offset="45%" stopColor="#FF8A1A" />
                <stop offset="80%" stopColor="#FFB800" />
                <stop offset="100%" stopColor="#FFE08A" />
              </linearGradient>
            </defs>
          </svg>

          {tiles.map((l, i) => {
            const fill = l.gradient ? `url(#${gradId})` : l.color;
            return (
              <div
                key={i}
                ref={(el) => {
                  layerRefs.current[i] = el;
                }}
                className="nwp__layer"
                style={{ opacity: l.alpha }}
              >
                <svg
                  className="nwp__layer-svg"
                  viewBox={`0 0 ${l.tile * 2} ${VIEW_H}`}
                  preserveAspectRatio="none"
                  aria-hidden
                >
                  <path d={l.path} fill={fill} />
                </svg>
              </div>
            );
          })}
        </div>

        {/* Overlay скрывает «непройденную» часть. Простой прямоугольник
            с background-color → CSS-transition по width идёт плавно
            и не ломает GPU compositing для движущихся слоёв. */}
        <div
          className="nwp__overlay"
          style={{ width: `calc(100% - ${clamped}%)` }}
          aria-hidden
        />

        {/* Мягкие края (через псевдоэлементы в CSS) — статичны, перекрывают
            левый и правый край волны, чтобы она «зажигалась» и «затухала». */}

        {showPercentage && (
          <span className="nwp__label" aria-hidden>
            {Math.round(clamped)}%
          </span>
        )}
      </div>

      {showTicks && (
        <div className="nwp-ticks" aria-hidden>
          {[0, 25, 50, 75, 100].map((p) => (
            <div key={p} className="nwp-ticks__item" style={{ left: `${p}%` }}>
              <span className="nwp-ticks__mark" />
              <span className="nwp-ticks__label">{p}%</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
