import { describe, expect, it } from 'vitest';

import { applyEvent, createEngine } from './engine';
import type { EngineState } from './types';
import {
  annotateChinese,
  buildHanziUnits,
  buildZhTarget,
  convertZhEngine,
  isChinesePunctuationEquivalent,
  isHanChar,
  normalizePunctuation,
} from './zh';

const TEXT = '你好，世界';
const PINYIN = 'nǐ hǎo shì jiè';

function commitAll(state: EngineState, text: string, t: number): EngineState {
  return applyEvent(state, { type: 'commit', text, t });
}

describe('annotateChinese', () => {
  it('注音按汉字对齐,标点位置为 null', () => {
    const annotated = annotateChinese(TEXT, PINYIN);
    expect(annotated.pinyin).toEqual(['nǐ', 'hǎo', null, 'shì', 'jiè']);
    expect(annotated.letters).toEqual(['ni', 'hao', null, 'shi', 'jie']);
  });

  it('音节数与汉字数不一致时抛错', () => {
    expect(() => annotateChinese('你好', 'nǐ')).toThrow(/注音数量不匹配/);
    expect(() => annotateChinese('你好', 'nǐ hǎo shì')).toThrow(/注音数量不匹配/);
  });

  it('非法音节抛错', () => {
    expect(() => annotateChinese('你', 'ni3')).toThrow(/拼音音节格式不合法/);
  });

  it('数字、空格、英文不占音节', () => {
    const annotated = annotateChinese('你 2 好 ok', 'nǐ hǎo');
    expect(annotated.pinyin).toEqual(['nǐ', null, null, null, 'hǎo', null, null, null]);
  });
});

describe('isHanChar / normalizePunctuation', () => {
  it('识别汉字与扩展区', () => {
    expect(isHanChar('你')).toBe(true);
    expect(isHanChar('〇')).toBe(true);
    expect(isHanChar('，')).toBe(false);
    expect(isHanChar('a')).toBe(false);
  });

  it('中文标点映射成英文半角', () => {
    expect(normalizePunctuation('，')).toBe(',');
    expect(normalizePunctuation('。')).toBe('.');
    expect(normalizePunctuation('？')).toBe('?');
    expect(normalizePunctuation('！')).toBe('!');
    expect(normalizePunctuation('a')).toBe('a');
  });
});

describe('buildHanziUnits', () => {
  it('只把汉字算作单元，标点与空格不计', () => {
    const units = buildHanziUnits('你好，世界 A');
    expect(units).toHaveLength(4);
    expect(units.map((unit) => unit.charIndex)).toEqual([0, 1, 3, 4]);
  });
});

describe('buildZhTarget', () => {
  it('汉字模式:目标就是原文,每个汉字一个单元', () => {
    const annotated = annotateChinese(TEXT, PINYIN);
    const target = buildZhTarget(annotated, 'hanzi');
    expect(target.target).toBe(TEXT);
    expect(target.display).toBe(TEXT);
    expect(target.units).toEqual([
      { charIndex: 0, start: 0, end: 1 },
      { charIndex: 1, start: 1, end: 2 },
      { charIndex: 3, start: 3, end: 4 },
      { charIndex: 4, start: 4, end: 5 },
    ]);
  });

  it('拼音模式:目标是无调字母串,标点用半角', () => {
    const annotated = annotateChinese(TEXT, PINYIN);
    const target = buildZhTarget(annotated, 'pinyin');
    expect(target.target).toBe('nihao,shijie');
    expect(target.units).toEqual([
      { charIndex: 0, start: 0, end: 2 },
      { charIndex: 1, start: 2, end: 5 },
      { charIndex: 3, start: 6, end: 9 },
      { charIndex: 4, start: 9, end: 12 },
    ]);
    expect(target.owner).toEqual([0, 0, 1, 1, 1, 2, 3, 3, 3, 4, 4, 4]);
  });

  it('拼音模式下空格与换行保留', () => {
    const annotated = annotateChinese('好 的\n好', 'hǎo de hǎo');
    const target = buildZhTarget(annotated, 'pinyin');
    expect(target.target).toBe('hao de\nhao');
  });

  it('ü 在键盘目标里写作 v,展示仍带声调', () => {
    const annotated = annotateChinese('女', 'nǚ');
    expect(annotated.pinyin).toEqual(['nǚ']);
    expect(buildZhTarget(annotated, 'pinyin').target).toBe('nv');
  });
});

describe('isChinesePunctuationEquivalent', () => {
  it('非严格模式下中文标点与半角等价', () => {
    expect(isChinesePunctuationEquivalent('，', ',')).toBe(true);
    expect(isChinesePunctuationEquivalent('。', '.')).toBe(true);
    expect(isChinesePunctuationEquivalent('你', '你')).toBe(true);
  });

  it('汉字不与字母/其他汉字等价', () => {
    expect(isChinesePunctuationEquivalent('你', 'n')).toBe(false);
    expect(isChinesePunctuationEquivalent('你', '好')).toBe(false);
    expect(isChinesePunctuationEquivalent('a', 'A')).toBe(false);
  });
});

describe('convertZhEngine', () => {
  it('汉字模式切拼音:保留已完成字数与计时', () => {
    const annotated = annotateChinese('你好世界', 'nǐ hǎo shì jiè');
    let engine = createEngine(buildZhTarget(annotated, 'hanzi').target);
    engine = commitAll(engine, '你好', 1_000);
    engine = applyEvent(engine, { type: 'tick', t: 2_000 });

    const converted = convertZhEngine(engine, annotated, 'hanzi', 'pinyin');
    expect(converted.target).toBe('nihaoshijie');
    expect(converted.cursor).toBe(5);
    expect(converted.status.slice(0, 5)).toEqual(['correct', 'correct', 'correct', 'correct', 'correct']);
    expect(converted.status.slice(5)).toEqual(Array(6).fill('idle'));
    expect(converted.startedAt).toBe(engine.startedAt);
    expect(converted.samples).toBe(engine.samples);
    expect(converted.keystrokes).toHaveLength(2);
  });

  it('拼音模式切汉字:半截音节退回该字起点,已完成字对错保留', () => {
    const annotated = annotateChinese('你好世界', 'nǐ hǎo shì jiè');
    let engine = createEngine(buildZhTarget(annotated, 'pinyin').target);
    engine = applyEvent(engine, { type: 'char', ch: 'n', t: 0 });
    engine = applyEvent(engine, { type: 'char', ch: 'i', t: 100 });
    engine = applyEvent(engine, { type: 'char', ch: 'x', t: 200 });

    const converted = convertZhEngine(engine, annotated, 'pinyin', 'hanzi');
    expect(converted.target).toBe('你好世界');
    expect(converted.cursor).toBe(1);
    expect(converted.status[0]).toBe('correct');
    expect(converted.status.slice(1)).toEqual(['wrong', 'idle', 'idle']);
    expect(converted.keystrokes).toHaveLength(1);
    expect(converted.keystrokes[0]?.correct).toBe(true);
  });

  it('已经结束的局不再转换', () => {
    const annotated = annotateChinese('好', 'hǎo');
    let engine = createEngine('hao', { speedUnit: 'cpm' });
    engine = commitAll(engine, 'hao', 0);
    expect(engine.endedAt).not.toBeNull();
    expect(convertZhEngine(engine, annotated, 'pinyin', 'hanzi')).toBe(engine);
  });
});
