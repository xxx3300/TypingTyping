/**
 * 文本工具。
 *
 * 引擎与渲染都以「Unicode 码点」为单位数位置,避免 emoji / 生僻字
 * 把一个代理对算成两个字符。英文场景等价于按字符拆分。
 */

/** 把字符串拆成 Unicode 码点数组 */
export function splitChars(text: string): readonly string[] {
  return Array.from(text);
}

/**
 * 归一化用户或内置语料里的空白:
 * - 统一成 \n 换行
 * - 压缩连续空格与空行
 * - 去掉首尾空白
 *
 * M1 的内置短文已经是干净的单段,这里主要给 M5 导入复用。
 */
export function normalizeWhitespace(text: string): string {
  return text
    .replace(/\r\n?/g, '\n')
    .replace(/[\u00a0\u3000]/g, ' ')
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .filter((line) => line.length > 0)
    .join('\n');
}
