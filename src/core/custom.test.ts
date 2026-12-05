import { describe, expect, it } from 'vitest';

import {
  CUSTOM_TEXT_MAX_CHARS,
  createCustomText,
  customTextId,
  isCustomTextOverLimit,
  normalizeCustomText,
} from './custom';

describe('normalizeCustomText', () => {
  it('统一换行、压缩空白、去掉空行', () => {
    expect(normalizeCustomText('  hello\r\n\r\nworld\t\tagain  ')).toBe('hello\nworld again');
  });

  it('全角空格转普通空格', () => {
    expect(normalizeCustomText('a\u3000b')).toBe('a b');
  });

  it('截断到单段上限', () => {
    const text = normalizeCustomText('a'.repeat(CUSTOM_TEXT_MAX_CHARS + 100));
    expect(text).toHaveLength(CUSTOM_TEXT_MAX_CHARS);
  });

  it('空文本清洗后为空', () => {
    expect(normalizeCustomText('   \n\n  ')).toBe('');
  });

  it('超过上限时能提前判断,给界面提示用', () => {
    expect(isCustomTextOverLimit('a'.repeat(CUSTOM_TEXT_MAX_CHARS))).toBe(false);
    expect(isCustomTextOverLimit('a'.repeat(CUSTOM_TEXT_MAX_CHARS + 1))).toBe(true);
  });
});

describe('customTextId', () => {
  it('同一语言同一文本得到同一个标识', () => {
    expect(customTextId('en', 'hello')).toBe(customTextId('en', 'hello'));
  });

  it('文本或语言变化时标识变化', () => {
    const base = customTextId('en', 'hello');
    expect(customTextId('en', 'hello!')).not.toBe(base);
    expect(customTextId('zh', 'hello')).not.toBe(base);
  });

  it('标识带语言前缀', () => {
    expect(customTextId('zh', '你好')).toMatch(/^zh-[0-9a-f]{8}$/);
  });
});

describe('createCustomText', () => {
  it('返回清洗后的当前文本', () => {
    const text = createCustomText('en', 'hello world', 123);
    expect(text).toMatchObject({
      id: customTextId('en', 'hello world'),
      language: 'en',
      text: 'hello world',
      updatedAt: 123,
    });
  });

  it('空文本返回 null', () => {
    expect(createCustomText('en', '  \n ', 123)).toBeNull();
  });
});
