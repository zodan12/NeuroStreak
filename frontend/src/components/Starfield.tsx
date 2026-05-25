import { useEffect, useRef } from 'react';
import './Starfield.css';

interface Star {
  x: number;
  y: number;
  r: number;
  opacity: number;
  twinkle: number;
}

interface Comet {
  x: number;
  y: number;
  len: number;
  speed: number;
  angle: number;
  opacity: number;
}

export function Starfield() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let stars: Star[] = [];
    let comets: Comet[] = [];
    let frame = 0;
    let raf = 0;

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      stars = Array.from({ length: Math.floor((w * h) / 9000) }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() * 1.4 + 0.3,
        opacity: Math.random() * 0.6 + 0.2,
        twinkle: Math.random() * Math.PI * 2,
      }));
    };

    const spawnComet = () => {
      if (comets.length >= 2) return;
      // Угол 120–160° от направления «вниз» (вверх с лёгким смещением вправо)
      const deg = 120 + Math.random() * 40;
      comets.push({
        x: Math.random() * w,
        y: h + 30 + Math.random() * 60,
        len: 55 + Math.random() * 75,
        speed: 3.5 + Math.random() * 2.5,
        angle: (deg * Math.PI) / 180,
        opacity: 0.45 + Math.random() * 0.35,
      });
    };

    const draw = () => {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);

      for (const s of stars) {
        const flicker = 0.55 + 0.45 * Math.sin(frame * 0.02 + s.twinkle);
        ctx.beginPath();
        ctx.fillStyle = `rgba(255,255,255,${s.opacity * flicker})`;
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      comets = comets.filter((c) => {
        c.x += Math.sin(c.angle) * c.speed;
        c.y += Math.cos(c.angle) * c.speed;

        const tailX = c.x - Math.sin(c.angle) * c.len;
        const tailY = c.y - Math.cos(c.angle) * c.len;
        const grad = ctx.createLinearGradient(tailX, tailY, c.x, c.y);
        grad.addColorStop(0, 'rgba(255,255,255,0)');
        grad.addColorStop(1, `rgba(255,220,180,${c.opacity})`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(c.x, c.y);
        ctx.stroke();

        return c.y > -c.len - 80 && c.x > -80 && c.x < w + 80;
      });

      frame++;
      if (frame % 400 === 0) spawnComet();
      if (frame % 900 === 100) spawnComet();

      raf = requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener('resize', resize);
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="starfield" aria-hidden />;
}
