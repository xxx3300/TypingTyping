import { useCallback, useEffect, type ReactElement } from 'react';

import {
  writeNewbieDone,
  writeOnboardingChoice,
  writeOnboardingSeen,
} from '../../storage/prefs';
import { navigate } from '../router';
import { useOnboardingStore } from '../state/onboarding-store';
import { usePracticeStore } from '../state/practice-store';
import OnboardingChoice from './OnboardingChoice';
import TypingIntro from './TypingIntro';

/**
 * 启动流程挂载点。
 *
 * 冷启动：动画 → 第一次打开时弹选择卡。
 * 选择卡也可以从首页语言卡再次触发（此时 intent 带语言）。
 * 所有持久化都走 storage/prefs，不在组件里碰 localStorage。
 */
export default function OnboardingHost(): ReactElement | null {
  const stage = useOnboardingStore((state) => state.stage);
  const intent = useOnboardingStore((state) => state.intent);
  const begin = useOnboardingStore((state) => state.begin);
  const finishIntro = useOnboardingStore((state) => state.finishIntro);
  const setChoice = useOnboardingStore((state) => state.setChoice);
  const close = useOnboardingStore((state) => state.close);

  useEffect(() => {
    begin();
  }, [begin]);

  const handleIntroDone = useCallback((): void => {
    writeOnboardingSeen();
    finishIntro();
  }, [finishIntro]);

  const pickLanguage = useCallback((): void => {
    if (intent.kind === 'language') {
      usePracticeStore.getState().setLanguage(intent.language);
    }
  }, [intent]);

  const handleNewbie = useCallback((): void => {
    writeOnboardingChoice('newbie');
    writeOnboardingSeen();
    setChoice('newbie');
    pickLanguage();
    close();
    navigate('/newbie');
  }, [close, pickLanguage, setChoice]);

  const handleVeteran = useCallback((): void => {
    writeOnboardingChoice('veteran');
    writeOnboardingSeen();
    writeNewbieDone();
    setChoice('veteran');
    pickLanguage();
    close();
    // 从语言卡进入时用户已经在等打字，直接进关卡；启动时则回首页选语言
    navigate(intent.kind === 'language' ? '/levels' : '/');
  }, [close, intent.kind, pickLanguage, setChoice]);

  const handleSkip = useCallback((): void => {
    writeOnboardingSeen();
    pickLanguage();
    close();
    navigate(intent.kind === 'language' ? '/levels' : '/');
  }, [close, intent.kind, pickLanguage]);

  if (stage === 'intro') {
    return <TypingIntro onDone={handleIntroDone} />;
  }

  if (stage === 'choice') {
    return (
      <OnboardingChoice
        intent={intent}
        onNewbie={handleNewbie}
        onVeteran={handleVeteran}
        onSkip={handleSkip}
      />
    );
  }

  return null;
}
