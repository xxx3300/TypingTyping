import { describe, expect, it } from 'vitest';

import { DRILL_GROUPS, getDrillGroup } from '../core/drills';
import { getLevel, ZH_LEVELS } from '../core/levels';
import { isValidPinyinSyllable, splitPinyin, tonelessSyllable } from '../core/pinyin';
import { annotateChinese, buildZhTarget, isHanChar } from '../core/zh';
import zhCharsSource from './zh-sources/zh-chars.source.json';
import zhTextsSource from './zh-sources/zh-texts.source.json';
import zhWordsSource from './zh-sources/zh-words.source.json';
import {
  buildChineseEndlessSource,
  buildChineseLevelSource,
  buildChinesePinyinLookup,
  CORPORA,
  DRILL_TEXTS,
  drillTextsFor,
  EN_ALL_WORDS,
  EN_COMMON_WORDS,
  EN_EXTENDED_WORDS,
  EN_FUNCTION_WORDS,
  EN_TEXTS,
  getChineseText,
  getDrillText,
  getEnglishText,
  joinChineseTexts,
  ZH_CHARS,
  ZH_TEXTS,
  ZH_WORDS,
} from './index';

function hanChars(text: string): string[] {
  return Array.from(text).filter(isHanChar);
}

describe('英文词表(§11.1 M1)', () => {
  it('常用 200 + 次常用 400 = 600 个不重复单词', () => {
    expect(EN_COMMON_WORDS).toHaveLength(200);
    expect(EN_EXTENDED_WORDS).toHaveLength(400);
    expect(EN_ALL_WORDS).toHaveLength(600);
    expect(new Set(EN_ALL_WORDS).size).toBe(600);
  });

  it('常用与次常用没有交集', () => {
    const extended = new Set(EN_EXTENDED_WORDS);
    const overlap = EN_COMMON_WORDS.filter((word) => extended.has(word));
    expect(overlap).toEqual([]);
  });

  it('功能词是常用词的子集,不是额外词条', () => {
    expect(EN_FUNCTION_WORDS.length).toBeGreaterThanOrEqual(50);
    const common = new Set(EN_COMMON_WORDS);
    expect(EN_FUNCTION_WORDS.every((word) => common.has(word))).toBe(true);
  });

  it('全部是小写英文单词,不含空格/标点/数字', () => {
    for (const word of EN_ALL_WORDS) {
      expect(word).toMatch(/^[a-z]+$/);
      expect(word.length).toBeGreaterThan(0);
    }
  });

  it('每个单词长度合理(方便打字,不塞超长词)', () => {
    for (const word of EN_ALL_WORDS) {
      expect(word.length).toBeLessThanOrEqual(16);
    }
  });
});

describe('英文短文(§11.1 M1)', () => {
  it('5 段,id 不重复', () => {
    expect(EN_TEXTS).toHaveLength(5);
    expect(new Set(EN_TEXTS.map((text) => text.id)).size).toBe(5);
  });

  it('每段 100-200 词,足够撑起长文本滚动', () => {
    for (const text of EN_TEXTS) {
      const words = text.text.split(' ').filter((word) => word.length > 0);
      expect(words.length).toBeGreaterThanOrEqual(100);
      expect(words.length).toBeLessThanOrEqual(200);
      expect(text.text.length).toBeGreaterThan(500);
    }
  });

  it('单段纯 ASCII、无换行、无连续空格、无首尾空格', () => {
    for (const text of EN_TEXTS) {
      expect(text.text).not.toMatch(/[^\x20-\x7e]/);
      expect(text.text).not.toContain('\n');
      expect(text.text).not.toContain('  ');
      expect(text.text).toBe(text.text.trim());
    }
  });

  it('都标注自写来源', () => {
    for (const text of EN_TEXTS) {
      expect(text.author).toBe('TypingTyping');
      expect(text.source).toBe('自写');
      expect(text.title.length).toBeGreaterThan(0);
    }
  });

  it('getEnglishText 能按 id 取到', () => {
    const first = EN_TEXTS[0];
    expect(first).toBeDefined();
    if (first) {
      expect(getEnglishText(first.id)?.title).toBe(first.title);
    }
    expect(getEnglishText('missing')).toBeUndefined();
  });
});

describe('语料索引', () => {
  it('已登记中英词表与短文', () => {
    expect(CORPORA.map((corpus) => corpus.id)).toEqual([
      'en-words',
      'en-texts',
      'zh-chars',
      'zh-words',
      'zh-texts',
    ]);
    expect(CORPORA.filter((corpus) => corpus.language === 'zh')).toHaveLength(3);
  });
});

describe('中文常用字(§11.1 M3)', () => {
  it('498 个不重复汉字,一字一注音', () => {
    const chars = Array.from(ZH_CHARS.text);
    expect(chars).toHaveLength(498);
    expect(new Set(chars).size).toBe(498);
    expect(chars.every(isHanChar)).toBe(true);

    const tokens = splitPinyin(ZH_CHARS.pinyin);
    expect(tokens).toHaveLength(chars.length);
    expect(tokens.every(isValidPinyinSyllable)).toBe(true);
  });
});

describe('中文常用词(§11.1 M3)', () => {
  it('160 个词,全部是汉字且带注音', () => {
    expect(ZH_WORDS).toHaveLength(160);
    expect(new Set(ZH_WORDS.map((word) => word.word)).size).toBe(160);

    for (const entry of ZH_WORDS) {
      const chars = Array.from(entry.word);
      expect(chars.every(isHanChar)).toBe(true);
      expect(chars.length).toBeGreaterThanOrEqual(2);
      const tokens = splitPinyin(entry.pinyin);
      expect(tokens).toHaveLength(chars.length);
      expect(tokens.every(isValidPinyinSyllable)).toBe(true);
    }
  });

  it('多音字按词义注音(银行 / 音乐 / 地方 / 觉得 / 照片)', () => {
    const map = new Map(ZH_WORDS.map((entry) => [entry.word, entry.pinyin]));
    expect(map.get('银行')).toBe('yín háng');
    expect(map.get('音乐')).toBe('yīn yuè');
    expect(map.get('地方')).toBe('dì fang');
    expect(map.get('觉得')).toBe('jué de');
    expect(map.get('照片')).toBe('zhào piàn');
  });
});

describe('中文注音短文(§11.1 M3)', () => {
  it('8 段,id 不重复,都标注自写来源', () => {
    expect(ZH_TEXTS).toHaveLength(8);
    expect(new Set(ZH_TEXTS.map((text) => text.id)).size).toBe(8);
    for (const text of ZH_TEXTS) {
      expect(text.author).toBe('TypingTyping');
      expect(text.source).toBe('自写');
      expect(text.title.length).toBeGreaterThan(0);
    }
  });

  it('每段 120–200 字,与注音一一对应', () => {
    for (const text of ZH_TEXTS) {
      const chars = hanChars(text.text);
      expect(chars.length).toBeGreaterThanOrEqual(120);
      expect(chars.length).toBeLessThanOrEqual(200);

      const tokens = splitPinyin(text.pinyin);
      expect(tokens).toHaveLength(chars.length);
      expect(tokens.every(isValidPinyinSyllable)).toBe(true);
    }
  });

  it('没有英文/数字,标点只使用中文标点和换行', () => {
    for (const text of ZH_TEXTS) {
      expect(text.text).not.toMatch(/[A-Za-z0-9]/);
      expect(text.text).not.toContain('\r');
      expect(text.text).not.toContain('  ');
      expect(text.text).toBe(text.text.trim());
    }
  });

  it('每段都能成功注音并构建两种模式的目标', () => {
    for (const text of ZH_TEXTS) {
      const annotated = annotateChinese(text.text, text.pinyin);
      expect(annotated.pinyin).toHaveLength(Array.from(text.text).length);

      const hanzi = buildZhTarget(annotated, 'hanzi');
      expect(hanzi.target).toBe(text.text);
      expect(hanzi.units).toHaveLength(hanChars(text.text).length);

      const pinyin = buildZhTarget(annotated, 'pinyin');
      expect(pinyin.target.length).toBeGreaterThanOrEqual(hanChars(text.text).length);
      expect(pinyin.units).toHaveLength(hanChars(text.text).length);
    }
  });

  it('getChineseText 能按 id 取到', () => {
    const first = ZH_TEXTS[0];
    expect(first).toBeDefined();
    if (first) expect(getChineseText(first.id)?.title).toBe(first.title);
    expect(getChineseText('missing')).toBeUndefined();
  });
});

describe('注音管线:生成物与源文本一致', () => {
  it('常用字按源文本去重后逐字一致', () => {
    const sourceChars = Array.from(
      new Set(Array.from(zhCharsSource.text).filter(isHanChar)),
    );
    expect(Array.from(ZH_CHARS.text)).toEqual(sourceChars);
  });

  it('常用词按源顺序去重后一致', () => {
    const sourceWords = Array.from(
      new Set(zhWordsSource.map((word) => word.trim()).filter((word) => word.length > 0)),
    );
    expect(ZH_WORDS.map((entry) => entry.word)).toEqual(sourceWords);
  });

  it('短文顺序与正文一致', () => {
    expect(ZH_TEXTS.map((text) => text.text)).toEqual(
      zhTextsSource.map((text) => text.text),
    );
    expect(ZH_TEXTS.map((text) => text.title)).toEqual(
      zhTextsSource.map((text) => text.title),
    );
  });
});

describe('中文关卡与无尽模式抽题', () => {
  it('字关卡抽 70 个字,注音与字一一对应', () => {
    const level = getLevel('zh', 1);
    expect(level).toBeDefined();
    if (!level) return;

    const source = buildChineseLevelSource(level);
    expect(Array.from(source.text)).toHaveLength(level.unitCount);
    expect(splitPinyin(source.pinyin)).toHaveLength(level.unitCount);
    expect(source.text).toBe(buildChineseLevelSource(level).text);
  });

  it('词关卡用空格分词,词数与注音组数对得上', () => {
    const level = getLevel('zh', 8);
    expect(level).toBeDefined();
    if (!level) return;

    const source = buildChineseLevelSource(level);
    const words = source.text.split(' ');
    expect(words).toHaveLength(level.unitCount);
    expect(splitPinyin(source.pinyin)).toHaveLength(hanChars(source.text).length);
  });

  it('每关都在 50–100 字之间,不再出现超长关', () => {
    for (const levelId of [1, 6, 13, 20]) {
      const level = getLevel('zh', levelId);
      expect(level).toBeDefined();
      if (!level) continue;

      const source = buildChineseLevelSource(level);
      const count = hanChars(source.text).length;
      expect(count).toBeGreaterThanOrEqual(50);
      expect(count).toBeLessThanOrEqual(100);
      expect(() => annotateChinese(source.text, source.pinyin)).not.toThrow();
    }
  });

  it('无尽模式拼 3 篇短文,注音能对齐', () => {
    const source = buildChineseEndlessSource(() => 0.3);
    const annotated = annotateChinese(source.text, source.pinyin);
    expect(annotated.pinyin.length).toBe(Array.from(source.text).length);
    expect(source.text.split('\n')).toHaveLength(3);
  });

  it('joinChineseTexts 用换行分隔并拼接注音', () => {
    const joined = joinChineseTexts(ZH_TEXTS.slice(0, 2));
    expect(joined.text).toContain('\n');
    expect(splitPinyin(joined.pinyin)).toHaveLength(hanChars(joined.text).length);
  });

  it('全部 20 个中文关卡都能注音并构建两种目标', () => {
    for (const level of ZH_LEVELS) {
      const source = buildChineseLevelSource(level);
      const annotated = annotateChinese(source.text, source.pinyin);
      const hanCount = hanChars(source.text).length;
      expect(hanCount).toBeGreaterThanOrEqual(50);
      expect(hanCount).toBeLessThanOrEqual(100);

      const hanzi = buildZhTarget(annotated, 'hanzi');
      expect(hanzi.units).toHaveLength(hanCount);

      const pinyin = buildZhTarget(annotated, 'pinyin');
      expect(pinyin.units).toHaveLength(hanCount);
      expect(pinyin.target.length).toBeGreaterThanOrEqual(hanCount);

      if (level.zhKind === 'chars') {
        expect(Array.from(source.text)).toHaveLength(level.unitCount);
      }
      if (level.zhKind === 'words') {
        expect(source.text.split(' ')).toHaveLength(level.unitCount);
      }
    }
  });
});

describe('专项题库(§11.1 M5)', () => {
  it('18 个分组各 10 篇,id 与分组 id 合法', () => {
    expect(DRILL_TEXTS).toHaveLength(DRILL_GROUPS.length * 10);
    expect(new Set(DRILL_TEXTS.map((text) => text.id)).size).toBe(DRILL_TEXTS.length);

    for (const group of DRILL_GROUPS) {
      const texts = drillTextsFor(group.id);
      expect(texts).toHaveLength(10);
      for (const text of texts) {
        expect(text.groupId).toBe(group.id);
        expect(text.language).toBe(group.language);
        expect(getDrillText(text.id)?.text).toBe(text.text);
      }
    }
  });

  it('每篇由 4 句拼成,比原来的单句长得多', () => {
    for (const text of DRILL_TEXTS) {
      if (text.language === 'zh') {
        expect(hanChars(text.text).length).toBeGreaterThanOrEqual(45);
      } else {
        expect(text.text.split(' ').filter((word) => word.length > 0).length).toBeGreaterThanOrEqual(
          28,
        );
      }
    }
  });

  it('中文专项逐字注音、能构建两种模式,且命中本组最小对立项', () => {
    for (const text of DRILL_TEXTS) {
      if (text.language !== 'zh') continue;
      const group = getDrillGroup(text.groupId);
      expect(group).toBeDefined();
      if (group === undefined || text.pinyin === undefined) continue;

      const chars = hanChars(text.text);
      const tokens = splitPinyin(text.pinyin);
      expect(tokens).toHaveLength(chars.length);
      expect(tokens.every(isValidPinyinSyllable)).toBe(true);
      expect(() => annotateChinese(text.text, text.pinyin ?? '')).not.toThrow();

      // 至少有一个字命中本组,否则这篇文本练不到目标组合
      const hits = tokens.filter((token) => {
        const syllable = tonelessSyllable(token);
        return group.members.some((member) =>
          group.category === 'zh-initial'
            ? syllable.startsWith(member)
            : syllable.endsWith(member),
        );
      });
      expect(hits.length).toBeGreaterThan(0);

      const annotated = annotateChinese(text.text, text.pinyin);
      expect(buildZhTarget(annotated, 'pinyin').units).toHaveLength(chars.length);
    }
  });

  it('英文专项只用 ASCII 字母与空格,且命中本组组合', () => {
    for (const text of DRILL_TEXTS) {
      if (text.language !== 'en') continue;
      const group = getDrillGroup(text.groupId);
      expect(group).toBeDefined();
      expect(text.text).toMatch(/^[a-z ]+$/);
      expect(text.text).toBe(text.text.trim());
      expect(text.text).not.toContain('  ');
      if (group !== undefined) {
        expect(group.members.some((member) => text.text.includes(member))).toBe(true);
      }
    }
  });

  it('推断用的拼音查找表覆盖所有专项汉字', () => {
    const lookup = buildChinesePinyinLookup();
    for (const text of DRILL_TEXTS) {
      if (text.language !== 'zh') continue;
      for (const char of hanChars(text.text)) {
        expect(lookup.get(char)).toBeDefined();
      }
    }
  });
});
