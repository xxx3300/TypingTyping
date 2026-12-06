import { useEffect, useRef, useState, type ReactElement } from 'react';

import { hexToRgb, type ThemeName } from '../../core/colors';
import type { AppearanceConfig } from '../../core/types';

/**
 * 背景皮肤画布(§9.1 / §9.2)。
 *
 * 唯一使用 canvas 的地方。只做装饰:
 * - keyboard：整页字母键帽网格，鼠标靠近亮起 / 下压；
 * - glow：深色主题下的鼠标光晕；
 * - trail：方格底纹 + 只跟鼠标的彩色拖尾。
 *
 * 硬规则：整体不透明度上限 0.18；练习进行中降到 30%；
 * prefers-reduced-motion 时只画静态底纹、不启动动画循环。
 */

const LETTERS = 'QWERTYUIOPASDFGHJKLZXCVBNM';
const TRAIL_COLORS = ['#ff5fa2', '#4d9bea', '#35b58a', '#f5a623'] as const;
const TRAIL_LIFE_MS = 900;

interface TrailPoint {
  readonly x: number;
  readonly y: number;
  readonly at: number;
  readonly hue: number;
}

/** 系统是否要求减少动效;变化时立即重绘为静态 */
function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (): void => {
      setReduced(query.matches);
    };
    query.addEventListener('change', handleChange);
    return () => {
      query.removeEventListener('change', handleChange);
    };
  }, []);

  return reduced;
}

/** 读一个 CSS 变量的当前值;取不到时回退,避免 canvas 画成黑色 */
function readToken(name: string, fallback: string): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value.length > 0 ? value : fallback;
}

function rgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
}

export interface SkinCanvasProps {
  readonly config: AppearanceConfig;
  readonly theme: ThemeName;
  /** 练习进行中:强度降到 30% */
  readonly dimmed: boolean;
}

export default function SkinCanvas({
  config,
  theme,
  dimmed,
}: SkinCanvasProps): ReactElement | null {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = usePrefersReducedMotion();
  const visible = config.skin !== 'none' && !(config.skin === 'glow' && theme !== 'dark');

  useEffect(() => {
    if (!visible) return undefined;

    const canvas = canvasRef.current;
    if (canvas === null) return undefined;
    const ctx = canvas.getContext('2d');
    if (ctx === null) return undefined;

    const skin = config.skin;
    const accent = readToken('--color-accent', '#6c4cff');
    const textColor = readToken('--color-text', '#1c1a2b');
    const monoFont = readToken('--font-mono', 'monospace');
    const color = config.effectColor;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    const state = {
      x: 0,
      y: 0,
      inside: false,
      pressUntil: 0,
      width: 1,
      height: 1,
      points: [] as TrailPoint[],
    };

    const applyOpacity = (): void => {
      const factor = dimmed ? 0.3 : 1;
      canvas.style.opacity = String(0.18 * config.intensity * factor);
    };
    applyOpacity();

    const drawKeyboard = (now: number): void => {
      const cell = 44;
      const gap = 7;
      const cols = Math.max(1, Math.floor((state.width + gap) / (cell + gap)));
      const rows = Math.max(1, Math.floor((state.height + gap) / (cell + gap)));
      const gridWidth = cols * cell + (cols - 1) * gap;
      const gridHeight = rows * cell + (rows - 1) * gap;
      const offsetX = (state.width - gridWidth) / 2;
      const offsetY = (state.height - gridHeight) / 2;

      ctx.font = `600 17px ${monoFont}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let row = 0; row < rows; row += 1) {
        for (let col = 0; col < cols; col += 1) {
          const x = offsetX + col * (cell + gap);
          const y = offsetY + row * (cell + gap);
          const cx = x + cell / 2;
          const cy = y + cell / 2;
          const distance = Math.hypot(cx - state.x, cy - state.y);
          // 只有精细指针靠近时才亮;无鼠标设备保持静态网格
          const hover = state.inside && finePointer ? Math.max(0, 1 - distance / 130) : 0;
          const pressing = now < state.pressUntil ? hover : 0;
          const strength = Math.min(1, hover + pressing * 0.6);

          roundRect(ctx, x, y, cell, cell, 10);
          ctx.fillStyle = rgba(accent, 0.02 + 0.14 * strength);
          ctx.fill();
          ctx.lineWidth = 1;
          ctx.strokeStyle = rgba(textColor, 0.04 + 0.12 * strength);
          ctx.stroke();

          const letter = LETTERS[(row * cols + col) % LETTERS.length] ?? 'A';
          // 字母是这档皮肤的识别点:在 0.18 总透明度下仍要能看出「键帽上有字」
          ctx.fillStyle = rgba(textColor, 0.2 + 0.55 * strength);
          // 下压:抬起时字母略向上,按下去时下移 2px
          ctx.fillText(letter, cx, cy + 2 * strength);
        }
      }
    };

    const drawGlow = (): void => {
      const cx = state.inside ? state.x : state.width * 0.5;
      const cy = state.inside ? state.y : state.height * 0.38;
      const radius = Math.max(state.width, state.height) * 0.42;
      const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      gradient.addColorStop(0, rgba(color, 0.95));
      gradient.addColorStop(0.32, rgba(color, 0.35));
      gradient.addColorStop(1, rgba(color, 0));
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, state.width, state.height);
    };

    const drawTrail = (now: number): void => {
      const size = 18;
      // 静态方格底纹:颜色很淡,只提供质感
      ctx.fillStyle = rgba(textColor, 0.07);
      for (let y = 0; y < state.height; y += size) {
        for (let x = 0; x < state.width; x += size) {
          if ((Math.floor(x / size) + Math.floor(y / size)) % 2 === 0) {
            ctx.fillRect(x, y, size, size);
          }
        }
      }

      if (reduced) return;

      // 只跟鼠标:拖尾点只由 pointermove 产生
      state.points = state.points.filter((point) => now - point.at < TRAIL_LIFE_MS);
      for (const point of state.points) {
        const age = (now - point.at) / TRAIL_LIFE_MS;
        const alpha = (1 - age) * 0.8;
        const colorValue =
          point.hue < 0 ? color : TRAIL_COLORS[point.hue % TRAIL_COLORS.length] ?? color;
        ctx.fillStyle = rgba(colorValue, alpha);
        roundRect(
          ctx,
          Math.floor(point.x / size) * size + 1,
          Math.floor(point.y / size) * size + 1,
          size - 2,
          size - 2,
          4,
        );
        ctx.fill();
      }
    };

    const draw = (now: number): void => {
      ctx.clearRect(0, 0, state.width, state.height);
      if (skin === 'keyboard') drawKeyboard(now);
      else if (skin === 'glow') drawGlow();
      else drawTrail(now);
    };

    const resize = (): void => {
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(1, rect.width);
      const height = Math.max(1, rect.height);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      state.width = width;
      state.height = height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(performance.now());
    };

    const handlePointerMove = (event: PointerEvent): void => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      state.x = ((event.clientX - rect.left) / rect.width) * state.width;
      state.y = ((event.clientY - rect.top) / rect.height) * state.height;
      state.inside = true;

      if (skin === 'trail') {
        const last = state.points[state.points.length - 1];
        const moved = last === undefined ? Infinity : Math.hypot(state.x - last.x, state.y - last.y);
        if (moved > 9) {
          state.points.push({
            x: state.x,
            y: state.y,
            at: performance.now(),
            hue: state.points.length % 2 === 0 ? -1 : state.points.length,
          });
          if (state.points.length > 140) state.points.shift();
        }
      }
    };

    const handlePointerLeave = (): void => {
      state.inside = false;
    };

    const handlePointerDown = (): void => {
      state.pressUntil = performance.now() + 180;
    };

    resize();
    window.addEventListener('resize', resize);

    // 减少动效 / 无鼠标设备:只画一次静态底纹,不跑 rAF
    const animated = !reduced && finePointer;
    if (animated) {
      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerdown', handlePointerDown);
      document.addEventListener('pointerleave', handlePointerLeave);
    }

    let raf = 0;
    if (animated) {
      const frame = (now: number): void => {
        draw(now);
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, [visible, config, theme, dimmed, reduced]);

  if (!visible) return null;
  return <canvas ref={canvasRef} className="skin-canvas" aria-hidden="true" />;
}
