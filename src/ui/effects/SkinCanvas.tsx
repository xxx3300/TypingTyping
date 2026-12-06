import { useEffect, useRef, useState, type ReactElement } from 'react';

import { hexToRgb, type ThemeName } from '../../core/colors';
import type { AppearanceConfig } from '../../core/types';

/**
 * 背景皮肤画布(§9.1 / §9.2)。
 *
 * 唯一使用 canvas 的地方。只做装饰:
 * - keyboard：整页字母键帽网格，鼠标靠近亮起 + 键帽下压；
 * - glow：主题色光晕 + 浅浅的鼠标拖尾（浅色 / 深色主题都有）；
 * - trail：方格底纹 + 彩色方格拖尾；点击时碎片向下坠落并淡出。
 *
 * 硬规则：整体不透明度固定 0.18；练习进行中降到 30%；
 * prefers-reduced-motion 时只画静态底纹、不启动动画循环。
 */

const LETTERS = 'QWERTYUIOPASDFGHJKLZXCVBNM';
const TRAIL_COLORS = ['#ff5fa2', '#4d9bea', '#35b58a', '#f5a623'] as const;

/** 皮肤整体不透明度(§9.2 上限) */
const SKIN_OPACITY = 0.18;
/** 练习进行中的倍数 */
const PRACTICE_FACTOR = 0.3;

interface TrailPoint {
  readonly x: number;
  readonly y: number;
  readonly at: number;
  readonly hue: number;
}

interface Fragment {
  x: number;
  y: number;
  vx: number;
  vy: number;
  readonly size: number;
  rotation: number;
  readonly spin: number;
  readonly at: number;
  readonly life: number;
  readonly color: string;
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
  const visible = config.skin !== 'none';

  useEffect(() => {
    if (!visible) return undefined;

    const canvas = canvasRef.current;
    if (canvas === null) return undefined;
    const ctx = canvas.getContext('2d');
    if (ctx === null) return undefined;

    const skin = config.skin;
    const accent = readToken('--color-accent', '#6c4cff');
    const accentStrong = readToken('--color-accent-strong', '#5233e0');
    const textColor = readToken('--color-text', '#1c1a2b');
    const monoFont = readToken('--font-mono', 'monospace');
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    const state = {
      x: 0,
      y: 0,
      inside: false,
      pressUntil: 0,
      lastFrame: 0,
      lastDrop: 0,
      lastHold: 0,
      pressed: false,
      width: 1,
      height: 1,
      points: [] as TrailPoint[],
      fragments: [] as Fragment[],
    };

    const applyOpacity = (): void => {
      canvas.style.opacity = String(SKIN_OPACITY * (dimmed ? PRACTICE_FACTOR : 1));
    };
    applyOpacity();

    const drawKeyboard = (now: number): void => {
      const cell = 38;
      const gap = 6;
      const step = cell + gap;
      // 横向铺满：列数向上取整，行首从 0 开始，错开行左侧再补半颗键。
      const cols = Math.max(1, Math.ceil((state.width + gap) / step));
      const rows = Math.max(1, Math.floor((state.height + gap) / step));
      const gridHeight = rows * cell + (rows - 1) * gap;
      const offsetX = 0;
      const offsetY = (state.height - gridHeight) / 2;

      ctx.font = `600 15px ${monoFont}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let row = 0; row < rows; row += 1) {
        // 相邻行错开三分之一键宽；错开行左侧补一颗键，
        // 避免行首留下空位，让整片键帽连续铺满。
        const shifted = row % 2 === 1;
        const rowShift = shifted ? cell / 3 : 0;
        const startCol = shifted ? -1 : 0;
        const endCol = shifted ? cols : cols - 1;

        for (let col = startCol; col <= endCol; col += 1) {
          const x = offsetX + rowShift + col * step;
          const y = offsetY + row * step;
          const cx = x + cell / 2;
          const cy = y + cell / 2;
          const distance = Math.hypot(cx - state.x, cy - state.y);
          // 只点亮光标所在的那一个键帽,避免整片泛光
          const hover =
            state.inside && finePointer ? Math.max(0, 1 - distance / 34) : 0;
          const pressing = now < state.pressUntil && distance < 34 ? 1 : 0;
          const strength = Math.min(1, hover * 0.85 + pressing * 0.6);

          // 键帽底部的投影:平时厚一点,按下去时变薄,形成「下沉」的感觉
          const shadowDepth = 4 - strength * 3;
          roundRect(ctx, x, y + shadowDepth, cell, cell, 8);
          ctx.fillStyle = rgba(textColor, 0.1 + 0.08 * strength);
          ctx.fill();

          // 键帽本体:靠近时下沉并略微收缩,按下时更明显
          const sink = strength * 4.5;
          const inset = strength * 1.4;
          const faceX = x + inset;
          const faceY = y + sink + inset;
          const faceSize = cell - inset * 2;
          roundRect(ctx, faceX, faceY, faceSize, faceSize, 7);
          ctx.fillStyle =
            strength > 0.02
              ? rgba(accent, 0.16 + 0.28 * strength)
              : rgba(textColor, 0.06);
          ctx.fill();
          ctx.lineWidth = 1;
          ctx.strokeStyle =
            strength > 0.02
              ? rgba(accentStrong, 0.35 + 0.4 * strength)
              : rgba(textColor, 0.22);
          ctx.stroke();

          const letterIndex = (row * (cols + 2) + (col + 1)) % LETTERS.length;
          const letter = LETTERS[letterIndex] ?? 'A';
          // 字母是这档皮肤的识别点;浅色主题下也要能看出「键帽上有字」
          ctx.fillStyle =
            strength > 0.02
              ? rgba(accentStrong, 0.65 + 0.3 * strength)
              : rgba(textColor, 0.46);
          ctx.fillText(letter, faceX + faceSize / 2, faceY + faceSize / 2 + 0.5);
        }
      }
    };

    const drawGlowTrail = (now: number): void => {
      // 光晕也有浅浅的拖尾:只由 pointermove 产生,短寿命、低透明度
      const points = state.points.filter((point) => now - point.at < 520);
      for (const point of points) {
        const age = (now - point.at) / 520;
        const radius = 34 * (1 - age * 0.45);
        const gradient = ctx.createRadialGradient(
          point.x,
          point.y,
          0,
          point.x,
          point.y,
          radius,
        );
        gradient.addColorStop(0, rgba(accent, 0.34 * (1 - age)));
        gradient.addColorStop(1, rgba(accent, 0));
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const drawGlow = (now: number): void => {
      const cx = state.inside ? state.x : state.width * 0.5;
      const cy = state.inside ? state.y : state.height * 0.38;
      const radius = Math.max(state.width, state.height) * 0.42;
      const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      gradient.addColorStop(0, rgba(accent, 0.62));
      gradient.addColorStop(0.34, rgba(accent, 0.26));
      gradient.addColorStop(1, rgba(accent, 0));
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, state.width, state.height);
      drawGlowTrail(now);
    };

    const updateFragments = (now: number): void => {
      const dt = state.lastFrame === 0 ? 0.016 : Math.min(0.05, (now - state.lastFrame) / 1000);
      state.lastFrame = now;

      for (const fragment of state.fragments) {
        fragment.vy += 1500 * dt;
        fragment.x += fragment.vx * dt;
        fragment.y += fragment.vy * dt;
        fragment.rotation += fragment.spin * dt;
      }
      state.fragments = state.fragments.filter(
        (fragment) => now - fragment.at < fragment.life,
      );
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
      state.points = state.points.filter((point) => now - point.at < 900);
      for (const point of state.points) {
        const age = (now - point.at) / 900;
        const alpha = (1 - age) * 0.8;
        const colorValue =
          point.hue < 0 ? accent : TRAIL_COLORS[point.hue % TRAIL_COLORS.length] ?? accent;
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

      // 按住不动时持续掉碎屑；点击仍然是一次大爆发
      if (state.pressed && now - state.lastHold > 90) {
        state.lastHold = now;
        spawnFragments('hold');
      }

      // 点击碎片:从光标位置向下自由落体,边落边旋转、淡出
      updateFragments(now);
      for (const fragment of state.fragments) {
        const progress = (now - fragment.at) / fragment.life;
        if (progress >= 1) continue;
        ctx.save();
        ctx.translate(fragment.x, fragment.y);
        ctx.rotate(fragment.rotation);
        ctx.fillStyle = rgba(fragment.color, (1 - progress) * 0.9);
        ctx.fillRect(-fragment.size / 2, -fragment.size / 2, fragment.size, fragment.size);
        ctx.restore();
      }
    };

    const draw = (now: number): void => {
      ctx.clearRect(0, 0, state.width, state.height);
      if (skin === 'keyboard') drawKeyboard(now);
      else if (skin === 'glow') drawGlow(now);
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

    const updatePointer = (event: PointerEvent): boolean => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return false;
      state.x = ((event.clientX - rect.left) / rect.width) * state.width;
      state.y = ((event.clientY - rect.top) / rect.height) * state.height;
      state.inside = true;
      return true;
    };

    const handlePointerMove = (event: PointerEvent): void => {
      if (!updatePointer(event)) return;

      if (skin === 'trail' || skin === 'glow') {
        const last = state.points[state.points.length - 1];
        const moved = last === undefined ? Infinity : Math.hypot(state.x - last.x, state.y - last.y);
        if (moved > 9) {
          state.points.push({
            x: state.x,
            y: state.y,
            at: performance.now(),
            hue: skin === 'glow' ? -1 : state.points.length % 2 === 0 ? -1 : state.points.length,
          });
          if (state.points.length > 140) state.points.shift();

          // 滑动时持续掉少量碎屑;点击时是一大把
          if (skin === 'trail') {
            const now = performance.now();
            if (now - state.lastDrop > 60) {
              state.lastDrop = now;
              spawnFragments('move');
            }
          }
        }
      }
    };

    const spawnFragments = (kind: 'click' | 'move' | 'hold'): void => {
      if (skin !== 'trail' || reduced) return;
      const colors = [accent, ...TRAIL_COLORS];
      // 点击是一大把；滑动持续掉 9-12 个；按住不动每 90ms 再掉 8-12 个
      const count =
        kind === 'click' ? 40 : kind === 'hold' ? 8 + Math.floor(Math.random() * 5) : 9 + Math.floor(Math.random() * 4);
      for (let index = 0; index < count; index += 1) {
        const angle = (Math.PI * 2 * index) / count + Math.random() * 0.5;
        const speed =
          kind === 'click'
            ? 60 + Math.random() * 180
            : kind === 'hold'
              ? 8 + Math.random() * 42
              : 10 + Math.random() * 40;
        // 长按掉落的碎屑里约三分之一先向上弹一点，再被重力拉回去
        const upward = kind === 'hold' && Math.random() < 0.34;
        state.fragments.push({
          x: state.x + (Math.random() - 0.5) * 10,
          y: state.y + (Math.random() - 0.5) * 10,
          vx:
            kind === 'click'
              ? Math.cos(angle) * speed
              : (Math.random() - 0.5) * 60,
          vy:
            kind === 'click'
              ? Math.sin(angle) * speed - 80 - Math.random() * 120
              : upward
                ? -(140 + Math.random() * 140)
                : kind === 'hold'
                  ? 18 + Math.random() * 40
                  : 24 + Math.random() * 56,
          size:
            kind === 'click'
              ? 4 + Math.random() * 6
              : kind === 'hold'
                ? 4.5 + Math.random() * 4
                : 4.5 + Math.random() * 4,
          rotation: Math.random() * Math.PI,
          spin: (Math.random() - 0.5) * (kind === 'click' ? 10 : 6),
          at: performance.now(),
          life:
            kind === 'click'
              ? 550 + Math.random() * 350
              : kind === 'hold'
                ? 480 + Math.random() * 320
                : 340 + Math.random() * 220,
          color: colors[index % colors.length] ?? accent,
        });
      }
    };

    const handlePointerDown = (event: PointerEvent): void => {
      updatePointer(event);
      state.pressUntil = performance.now() + 220;
      state.pressed = true;
      state.lastHold = performance.now();
      spawnFragments('click');
    };

    const handlePointerUp = (): void => {
      state.pressed = false;
    };

    const handlePointerCancel = (): void => {
      state.pressed = false;
    };

    const handleBlur = (): void => {
      state.pressed = false;
    };

    const handlePointerLeave = (): void => {
      state.inside = false;
    };

    resize();
    window.addEventListener('resize', resize);

    // 减少动效 / 无鼠标设备:只画一次静态底纹,不跑 rAF
    const animated = !reduced && finePointer;
    if (animated) {
      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerdown', handlePointerDown);
      window.addEventListener('pointerup', handlePointerUp);
      window.addEventListener('pointercancel', handlePointerCancel);
      window.addEventListener('blur', handleBlur);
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
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerCancel);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, [visible, config, theme, dimmed, reduced]);

  if (!visible) return null;
  return <canvas ref={canvasRef} className="skin-canvas" aria-hidden="true" />;
}
