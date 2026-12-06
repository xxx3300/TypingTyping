import { create } from 'zustand';

import type { Language } from '../../core/types';
import {
  readOnboardingChoice,
  readOnboardingSeen,
  type OnboardingChoice,
} from '../../storage/prefs';

/**
 * 首次引导流程（M7）。
 *
 * 冷启动先播打字动画，再决定要不要弹「新手 / 老手」选择卡。
 * 选择卡可以由启动触发，也可以在用户点语言卡时再次触发；
 * 「先随便逛逛」不写选择结果，因此下次点语言卡还会出现。
 */

export type OnboardingStage = 'idle' | 'intro' | 'choice';

/** 选择卡从哪来：启动自动弹出 / 点语言卡触发 */
export type OnboardingIntent =
  | { readonly kind: 'boot' }
  | { readonly kind: 'language'; readonly language: Language };

interface OnboardingStore {
  readonly stage: OnboardingStage;
  readonly intent: OnboardingIntent;
  /** 已写下的选择；null 表示还没选过 */
  readonly choice: OnboardingChoice | null;
  /** 启动动画是否已经看过；决定动画结束后要不要自动弹选择卡 */
  readonly seen: boolean;
  /** 动画是否已经决定过（防止 StrictMode 重复启动） */
  readonly booted: boolean;
  /** 冷启动调用一次 */
  readonly begin: () => void;
  /** 动画播完或用户跳过动画 */
  readonly finishIntro: () => void;
  /** 点首页语言卡时再次弹选择卡 */
  readonly showLanguageChoice: (language: Language) => void;
  readonly setChoice: (choice: OnboardingChoice) => void;
  /** 关闭选择卡，不改变 choice */
  readonly close: () => void;
  /** 设置页「重新开始」：清空进度与标记，重新播动画 */
  readonly replay: () => void;
}

const initialChoice = readOnboardingChoice();

export const useOnboardingStore = create<OnboardingStore>((set, get) => ({
  stage: 'idle',
  intent: { kind: 'boot' },
  choice: initialChoice,
  seen: readOnboardingSeen(),
  booted: false,

  begin: () => {
    if (get().booted) return;
    set({ booted: true });

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      if (!get().seen && get().choice === null) {
        set({ stage: 'choice', intent: { kind: 'boot' } });
      }
      return;
    }

    set({ stage: 'intro', intent: { kind: 'boot' } });
  },

  finishIntro: () => {
    if (get().stage !== 'intro') return;
    const firstTime = !get().seen && get().choice === null;
    set({
      stage: firstTime ? 'choice' : 'idle',
      seen: true,
      ...(firstTime ? { intent: { kind: 'boot' } as const } : {}),
    });
  },

  showLanguageChoice: (language) => {
    set({
      stage: 'choice',
      intent: { kind: 'language', language },
    });
  },

  setChoice: (choice) => {
    set({ choice });
  },

  close: () => {
    set({ stage: 'idle' });
  },

  replay: () => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    set({
      stage: reduceMotion ? 'choice' : 'intro',
      intent: { kind: 'boot' },
      choice: null,
      seen: false,
      booted: true,
    });
  },
}));
