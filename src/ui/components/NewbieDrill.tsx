import { useCallback, useEffect, useMemo, useRef, useState, type ReactElement } from 'react';

import { applyEvent, createEngine } from '../../core/engine';
import { computeMetrics } from '../../core/metrics';
import {
  learnedKeysThrough,
  NEWBIE_PASS_ACCURACY,
  isNewbiePassed,
  type NewbieLesson,
} from '../../core/newbie';
import type { EngineState, InputEvent } from '../../core/types';
import { splitChars } from '../../core/text';
import KeyboardDiagram from './KeyboardDiagram';

/**
 * 新手村跟打。
 *
 * 不复用正式打字页：这里的文本短、目标是「按准」，结果只判断准确率，
 * 不写 Session、不评星、不弹正式结算层。引擎仍用同一个纯状态机。
 */

export interface NewbieDrillProps {
  readonly lesson: NewbieLesson;
  /** 本关之后还有没有下一关 */
  readonly hasNext: boolean;
  /** 首次达标时调用一次；父组件负责写 localStorage */
  readonly onPass: (lessonId: number, accuracy: number) => void;
  readonly onNext: () => void;
  readonly onExit: () => void;
}

interface DrillWord {
  readonly chars: readonly { readonly ch: string; readonly index: number }[];
}

function buildWords(text: string): readonly DrillWord[] {
  const words: { ch: string; index: number }[][] = [];
  let current: { ch: string; index: number }[] = [];

  splitChars(text).forEach((ch, index) => {
    if (ch === ' ') {
      words.push(current);
      current = [];
      return;
    }
    current.push({ ch, index });
  });
  words.push(current);

  return words.map((chars) => ({ chars }));
}

export default function NewbieDrill({
  lesson,
  hasNext,
  onPass,
  onNext,
  onExit,
}: NewbieDrillProps): ReactElement {
  const [engine, setEngine] = useState<EngineState>(() =>
    createEngine(lesson.text, { strict: false, limitMs: null, speedUnit: 'wpm' }),
  );
  const reportedRef = useRef(false);
  const words = useMemo(() => buildWords(lesson.text), [lesson.text]);
  const targetChars = useMemo(() => splitChars(lesson.text), [lesson.text]);
  const learnedKeys = useMemo(() => learnedKeysThrough(lesson.id), [lesson.id]);

  const metrics = useMemo(() => computeMetrics(engine, { language: 'en' }), [engine]);
  const finished = engine.endedAt !== null;
  const passed = finished && isNewbiePassed(metrics.accuracy);
  const expected = targetChars[engine.cursor] ?? '';
  const activeKey = expected === ' ' ? null : expected;

  const restart = useCallback((): void => {
    reportedRef.current = false;
    setEngine(
      createEngine(lesson.text, { strict: false, limitMs: null, speedUnit: 'wpm' }),
    );
  }, [lesson.text]);

  const send = useCallback((event: InputEvent): void => {
    setEngine((previous) => {
      if (previous.endedAt !== null) return previous;
      return applyEvent(previous, event);
    });
  }, []);

  // 达标只上报一次；重开时由 restart 复位
  useEffect(() => {
    if (!finished || reportedRef.current) return;
    reportedRef.current = true;
    if (isNewbiePassed(metrics.accuracy)) {
      onPass(lesson.id, metrics.accuracy);
    }
  }, [finished, metrics.accuracy, onPass, lesson.id]);

  // 输入只用键盘。Esc 返回指法介绍；Tab 重开。
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.isComposing) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        onExit();
        return;
      }

      if (finished) return;

      if (event.key === 'Tab') {
        event.preventDefault();
        restart();
        return;
      }

      if (event.key === 'Backspace') {
        event.preventDefault();
        send({ type: 'backspace', t: performance.now() });
        return;
      }

      if (event.key === 'Enter' || event.key.length !== 1) return;

      event.preventDefault();
      send({ type: 'char', ch: event.key, t: performance.now() });
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [finished, onExit, restart, send]);

  if (finished) {
    const seconds = Math.max(0, metrics.durationMs) / 1_000;
    return (
      <section className={passed ? 'newbie-result is-pass' : 'newbie-result is-fail'}>
        <div className="newbie-result__badge" aria-hidden="true">
          {passed ? (
            <svg viewBox="0 0 48 48" focusable="false">
              <circle cx="24" cy="24" r="20" />
              <path d="M14 24.5l6.5 6.5L34 17" />
            </svg>
          ) : (
            <svg viewBox="0 0 48 48" focusable="false">
              <circle cx="24" cy="24" r="20" />
              <path d="M17 17l14 14" />
              <path d="M31 17L17 31" />
            </svg>
          )}
        </div>

        <h2 className="newbie-result__title">
          {passed ? (hasNext ? '过关！' : '毕业！') : '再稳一点'}
        </h2>
        <p className="newbie-result__accuracy">
          {passed ? '准确率 ' : '这一局准确率 '}
          <strong>{metrics.accuracy.toFixed(1)}%</strong>
          {passed ? '，达标' : `，需要 ≥ ${NEWBIE_PASS_ACCURACY}%`}
        </p>

        <div className="newbie-result__meta">
          <span>用时 {seconds.toFixed(1)} 秒</span>
          <span>{targetChars.length} 个字符</span>
          <span>{lesson.title}</span>
        </div>

        <p className="newbie-result__note">
          {passed
            ? hasNext
              ? '进度已记下，不计入正式成绩。'
              : '16 关全部完成。关卡页的新手村卡已经盖章。'
            : '慢一点，先把每个键按准；准确率够了就会解锁下一关。'}
        </p>

        <div className="newbie-result__actions">
          {passed ? (
            <button type="button" className="button button--primary" onClick={onNext}>
              {hasNext ? '下一关' : '进入闯关'}
            </button>
          ) : (
            <button type="button" className="button button--primary" onClick={restart}>
              再练一次
            </button>
          )}

          {passed ? (
            <button type="button" className="button" onClick={restart}>
              再练一次
            </button>
          ) : null}

          <button type="button" className="button" onClick={onExit}>
            回地图
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="newbie-drill">
      <div className="newbie-drill__hud">
        <span>
          准确率 <strong>{metrics.accuracy.toFixed(0)}%</strong>
        </span>
        <span>
          {engine.cursor} / {targetChars.length}
        </span>
        <span className="newbie-drill__target">
          目标键 <b>{expected === ' ' ? '空格' : expected.toUpperCase()}</b>
        </span>
      </div>

      <div className="newbie-drill__text" data-testid="newbie-board">
        {words.map((word, wordIndex) => {
          const last = word.chars.at(-1);
          const spaceIndex = last === undefined ? -1 : last.index + 1;
          const isLast = wordIndex === words.length - 1;

          return (
            <span className="newbie-word" key={wordIndex}>
              {word.chars.map((item) => {
                const status = engine.status[item.index] ?? 'idle';
                const classes = ['newbie-char', `newbie-char--${status}`];
                if (item.index === engine.cursor) classes.push('newbie-char--cursor');
                return (
                  <span className={classes.join(' ')} key={item.index}>
                    {item.ch}
                  </span>
                );
              })}

              {isLast ? null : (
                <span
                  className={
                    engine.cursor === spaceIndex
                      ? `newbie-char newbie-char--space newbie-char--${
                          engine.status[spaceIndex] ?? 'idle'
                        } newbie-char--cursor`
                      : `newbie-char newbie-char--space newbie-char--${
                          engine.status[spaceIndex] ?? 'idle'
                        }`
                  }
                >
                  {' '}
                </span>
              )}
            </span>
          );
        })}
      </div>

      <div className="newbie-drill__hintline">
        <span>按下第一个键开始计时</span>
        <span>
          下一个：<b>{expected === ' ' ? '空格' : expected.toUpperCase()}</b>
        </span>
      </div>

      <KeyboardDiagram
        compact
        activeKeys={[]}
        learnedKeys={learnedKeys}
        activeKey={activeKey}
      />

      <p className="newbie-drill__tip">{lesson.tip}</p>
      <p className="newbie-drill__note">打不出字的话，先按 Win + 空格切到英文键盘。</p>
    </section>
  );
}
