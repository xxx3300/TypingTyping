import fullStandingFront from '../assets/characters/full/01-standing-front.webp';
import fullSittingKnees from '../assets/characters/full/02-sitting-knees.webp';
import fullStandingSide from '../assets/characters/full/03-standing-side.webp';
import fullSittingCrossed from '../assets/characters/full/04-sitting-crossed.webp';
import halfFront from '../assets/characters/half/05-half-front.webp';
import halfSide from '../assets/characters/half/06-half-side.webp';
import halfLowered from '../assets/characters/half/07-half-lowered.webp';
import halfDisgust from '../assets/characters/half/08-half-disgust.webp';
import halfSurprise from '../assets/characters/half/09-half-surprise.webp';
import halfSurpriseGlow from '../assets/characters/half/09b-half-surprise-glow.webp';
import { RESULT_HIGH_LINES, RESULT_LOW_LINES } from './pet-lines';
import type { StarRating } from '../core/types';

export type BubbleSide = 'left' | 'right';

/**
 * 首页全身像。
 *
 * `bubbleSide` 是气泡在角色哪一侧;角色会被放到相反一侧。
 * `bubbleTop` 用来微调坐姿/站姿时气泡的垂直位置。
 * `mouthY` 是嘴巴在角色框内的纵向比例,气泡尾巴的小圆环按它对齐。
 * 这些值按裁切后的图配置,不要只按文件名猜。
 */
export interface FullCharacter {
  readonly id: string;
  readonly src: string;
  readonly aspect: number;
  readonly bubbleSide: BubbleSide;
  readonly bubbleTop: number;
  /** 嘴巴中心在角色宽度 / 高度上的比例(0 = 左/头顶,1 = 右/脚底) */
  readonly mouthX: number;
  readonly mouthY: number;
}

export interface HalfCharacter {
  readonly id: string;
  readonly src: string;
  readonly aspect: number;
}

export const FULL_CHARACTERS: readonly FullCharacter[] = [
  {
    id: 'standing-front',
    src: fullStandingFront,
    aspect: 0.4745,
    bubbleSide: 'right',
    bubbleTop: 2,
    mouthX: 0.52,
    mouthY: 0.19,
  },
  {
    id: 'sitting-knees',
    src: fullSittingKnees,
    aspect: 0.7473,
    bubbleSide: 'left',
    bubbleTop: 8,
    mouthX: 0.4,
    mouthY: 0.23,
  },
  {
    id: 'standing-side',
    src: fullStandingSide,
    aspect: 0.4936,
    bubbleSide: 'left',
    bubbleTop: 0,
    mouthX: 0.5,
    mouthY: 0.18,
  },
  {
    id: 'sitting-crossed',
    src: fullSittingCrossed,
    aspect: 0.7318,
    bubbleSide: 'right',
    bubbleTop: 10,
    mouthX: 0.5,
    mouthY: 0.23,
  },
];

export const HALF_CHARACTERS: readonly HalfCharacter[] = [
  { id: 'half-front', src: halfFront, aspect: 0.761 },
  { id: 'half-side', src: halfSide, aspect: 0.758 },
  { id: 'half-lowered', src: halfLowered, aspect: 0.77 },
];

/** 结算页情绪形象:1–2 星嫌弃,4–5 星惊喜,3 星用上面几张随机 */
export const DISGUST_HALF: HalfCharacter = {
  id: 'half-disgust',
  src: halfDisgust,
  aspect: 0.75,
};

export const SURPRISE_HALVES: readonly HalfCharacter[] = [
  { id: 'half-surprise', src: halfSurprise, aspect: 0.75 },
  { id: 'half-surprise-glow', src: halfSurpriseGlow, aspect: 0.75 },
];

/** 按星级选结算页角色池;局太短(null)与 3 星用普通半身 */
export function resultCharacterPool(stars: StarRating | null): readonly HalfCharacter[] {
  if (stars === 1 || stars === 2) return [DISGUST_HALF];
  if (stars === 4 || stars === 5) return SURPRISE_HALVES;
  return HALF_CHARACTERS;
}

/** 随机挑一个,尽量避免和上一个相同 */
export function pickRandom<T>(items: readonly T[], current?: T): T {
  if (items.length === 0) throw new Error('角色素材为空');
  const pool = current === undefined ? items : items.filter((item) => item !== current);
  const source = pool.length > 0 ? pool : items;
  const picked = source[Math.floor(Math.random() * source.length)];
  return picked ?? items[0]!;
}

/** 随机一个下标,尽量避免和上一个相同 */
export function pickIndex(length: number, current?: number): number {
  if (length <= 0) return 0;
  if (length === 1) return 0;
  const next = Math.floor(Math.random() * (length - 1));
  if (current === undefined) return next;
  return next >= current ? next + 1 : next;
}

/** 根据综合分/星级挑一句,高分和低分用不同语气 */
export function pickCheer(score: number | null, stars: number | null): string {
  const high = (score ?? 0) >= 60 || (stars ?? 0) >= 4;
  const pool = high ? RESULT_HIGH_LINES : RESULT_LOW_LINES;
  return pool[Math.floor(Math.random() * pool.length)] ?? pool[0] ?? '';
}
