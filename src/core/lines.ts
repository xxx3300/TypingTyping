/**
 * 打字区长文本换行计算。
 *
 * 只算「目标文本怎么分成一行一行」,不碰 DOM。渲染层根据容器宽度量出
 * 每行最多放几个字符,再把结果交给这里。这样虚拟滚动只需渲染可见行,
 * 500 字以上的文本也不会把全部字符塞进 DOM。
 */

/** 一行在目标文本中的范围:[start, end),单位是码点下标 */
export interface LineRange {
  readonly start: number;
  readonly end: number;
}

/** 每行最少字符数,防止容器极窄时算出 0 个字符的死循环 */
const MIN_CHARS_PER_LINE = 8;

/** 中文避头标点:不能出现在行首 */
const CLOSING_PUNCTUATION = new Set(
  Array.from('，。！？；：、）》」』”’…·'),
);

/** 中文避尾标点:不能出现在行尾 */
const OPENING_PUNCTUATION = new Set(Array.from('（《「『“‘'));

/** 换行选项 */
export interface WrapOptions {
  /**
   * 中文避头尾。开启时:
   * - 行首是收尾标点 → 把它留在上一行(允许该行多 1 个字符)
   * - 行尾是开启标点 → 把它推到下一行
   */
  readonly hangingPunctuation?: boolean;
}

/**
 * 按最大字符数贪心换行,优先在空格处断行,避免把英文单词拆开。
 *
 * 规则:
 * - 每行长度不超过 maxCharsPerLine
 * - 中文开启 `hangingPunctuation` 时按避头尾微调(最多 ±1 字符)
 * - 尽量在行尾附近最后一个空格后断行;找不到合适空格时硬切
 * - 不增删任何字符,所有行的切片拼起来就是原文
 * - 遇到 \n 一定断行(中文段落/M5 导入可能带换行)
 */
export function wrapChars(
  chars: readonly string[],
  maxCharsPerLine: number,
  options: WrapOptions = {},
): readonly LineRange[] {
  const limit = Math.max(MIN_CHARS_PER_LINE, Math.floor(maxCharsPerLine));
  const total = chars.length;
  if (total === 0) return [];

  const lines: LineRange[] = [];
  let start = 0;

  while (start < total) {
    let end = Math.min(start + limit, total);

    // 显式换行优先
    const newline = chars.indexOf('\n', start);
    if (newline >= start && newline < end) {
      lines.push({ start, end: newline + 1 });
      start = newline + 1;
      continue;
    }

    if (options.hangingPunctuation === true && end < total) {
      // 行尾悬着开引号/开括号不美观,把它推到下一行
      while (end > start + 1 && OPENING_PUNCTUATION.has(chars[end - 1] ?? '')) {
        end -= 1;
      }
      // 行首是收尾标点,把它留在上一行(只多允许 1 个字符)
      if (CLOSING_PUNCTUATION.has(chars[end] ?? '')) {
        end += 1;
      }
    }

    if (end < total) {
      // 只在行长的后半段找空格,避免一行只剩一两个单词
      const searchFrom = start + Math.floor(limit / 2);
      let breakAt = -1;
      for (let i = end - 1; i >= searchFrom; i -= 1) {
        if (chars[i] === ' ' || chars[i] === '\n') {
          breakAt = i;
          break;
        }
      }
      if (breakAt >= start) {
        end = breakAt + 1;
      }
    }

    // 理论上不会出现,但保证循环一定前进
    if (end <= start) end = Math.min(start + 1, total);

    lines.push({ start, end });
    start = end;
  }

  return lines;
}

/** 找出某个字符下标落在第几行。cursor 等于总长度时落在最后一行行尾 */
export function findLineIndex(lines: readonly LineRange[], cursor: number): number {
  if (lines.length === 0) return 0;
  let low = 0;
  let high = lines.length - 1;
  let result = 0;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const line = lines[mid];
    if (!line) break;

    if (cursor >= line.start) {
      result = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }

  return result;
}
