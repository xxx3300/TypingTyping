import {
  memo,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
  type RefObject,
} from 'react';

import { findLineIndex, wrapChars, type LineRange } from '../../core/lines';
import { splitChars } from '../../core/text';
import { buildZhTarget, normalizePunctuation } from '../../core/zh';
import type {
  AnnotatedChinese,
  CharStatus,
  Language,
  ZhMode,
} from '../../core/types';

/**
 * 虚拟滚动的打字区。
 *
 * 目标文本按「行」切开,只渲染视口附近的行,500 字以上也不会把全部字符塞进 DOM。
 * 中文拼音模式一行仍然按「汉字」折行:每个汉字是一个小格子,上面汉字、下面拼音,
 * 逐字母着色;行高固定 96,和 practice.css 的变量保持一致。
 *
 * 汉字模式下这里还放一个透明的隐藏 textarea,让系统输入法有地方上屏
 * (composition 事件只会在可编辑元素上触发)。它不显示候选以外的任何内容。
 */

const LINE_HEIGHT = 88;
const VISIBLE_LINES = 4;
const VIRTUAL_THRESHOLD = VISIBLE_LINES + 2;
const MIN_CHARS_PER_LINE = 24;
const MAX_CHARS_PER_LINE = 48;

export interface TypingAreaProps {
  readonly target: string;
  readonly displayTarget: string;
  readonly status: readonly CharStatus[];
  readonly cursor: number;
  /** 换局时 +1,用来重置滚动并重播淡入 */
  readonly sessionId: number;
  readonly paused: boolean;
  readonly finished: boolean;
  readonly frameRef: RefObject<HTMLDivElement>;
  readonly language: Language;
  readonly zhMode: ZhMode;
  readonly zh: AnnotatedChinese | null;
  /** 汉字模式下的隐藏输入法输入框 */
  readonly imeInputRef: RefObject<HTMLTextAreaElement>;
  readonly onImeCommit: (text: string) => void;
  readonly onImeCompositionStart: () => void;
  readonly onRequestFocus: () => void;
}

function renderLine(
  line: LineRange,
  lineIndex: number,
  chars: readonly string[],
  status: readonly CharStatus[],
  cursor: number,
  cursorLine: number,
  finished: boolean,
): ReactElement {
  const nodes: ReactElement[] = [];

  for (let index = line.start; index < line.end; index += 1) {
    const ch = chars[index] ?? '';
    const charStatus = status[index] ?? 'idle';
    const classes = ['tchar', `tchar--${charStatus}`];
    if (!finished && index === cursor) classes.push('tchar--cursor');

    nodes.push(
      <span className={classes.join(' ')} key={index}>
        {ch === '\n' ? ' ' : ch}
      </span>,
    );
  }

  const showEndCaret = !finished && cursorLine === lineIndex && cursor >= line.end;
  if (showEndCaret) {
    nodes.push(<span className="tchar tchar--caret" key="caret" />);
  }

  return (
    <div
      className="typing__line"
      key={lineIndex}
      style={{ top: lineIndex * LINE_HEIGHT }}
      aria-hidden="true"
    >
      {nodes}
    </div>
  );
}

/** 一个汉字的拼音字母状态;汉字颜色取聚合结果 */
function aggregateStatus(statuses: readonly CharStatus[]): CharStatus {
  let allDone = true;
  let anyFixed = false;
  for (const item of statuses) {
    if (item === 'wrong') return 'wrong';
    if (item !== 'correct' && item !== 'fixed') allDone = false;
    if (item === 'fixed') anyFixed = true;
  }
  if (allDone && statuses.length > 0) return anyFixed ? 'fixed' : 'correct';
  return 'idle';
}

interface PinyinLineInput {
  readonly line: LineRange;
  readonly lineIndex: number;
  readonly chars: readonly string[];
  readonly zh: AnnotatedChinese;
  readonly target: string;
  readonly starts: readonly number[];
  readonly status: readonly CharStatus[];
  readonly cursor: number;
  readonly finished: boolean;
}

function renderPinyinLine({
  line,
  lineIndex,
  chars,
  zh,
  target,
  starts,
  status,
  cursor,
  finished,
}: PinyinLineInput): ReactElement {
  const nodes: ReactElement[] = [];

  for (let index = line.start; index < line.end; index += 1) {
    const ch = chars[index] ?? '';
    const start = starts[index] ?? -1;
    const nextStart = starts[index + 1];
    const end = start < 0 ? -1 : nextStart !== undefined && nextStart >= 0 ? nextStart : target.length;
    const letters = start >= 0 ? splitChars(target.slice(start, end)) : [];
    const statuses = start >= 0 ? status.slice(start, end) : [];
    const charStatus = aggregateStatus(statuses);
    const pinyin = zh.pinyin[index] ?? null;
    // 展示带声调拼音,但比对用的是无声调字母;两者逐字符对齐,长度相同
    const displayLetters = pinyin === null ? [] : splitChars(pinyin);
    // 拼音模式只用英文键盘:标点显示成实际要敲的半角字符
    const shownHan = pinyin === null ? normalizePunctuation(ch) : ch;
    const caretHere = !finished && pinyin === null && cursor === start;

    const letterNodes = letters.map((letter, offset) => {
      const letterIndex = start + offset;
      const letterStatus = statuses[offset] ?? 'idle';
      const classes = ['plet', `plet--${letterStatus}`];
      if (!finished && cursor === letterIndex) classes.push('plet--cursor');
      const shown = displayLetters[offset] ?? letter;

      return (
        <span className={classes.join(' ')} key={letterIndex}>
          {shown === ' ' ? '\u00a0' : shown}
        </span>
      );
    });

    nodes.push(
      <span
        className={`pchar pchar--${charStatus}${ch === ' ' ? ' pchar--space' : ''}`}
        key={index}
      >
        <span className="pchar__pin" aria-hidden="true">
          {pinyin === null ? '\u00a0' : letterNodes}
          {caretHere ? <span className="plet plet--caret" /> : null}
        </span>
        <span className="pchar__han">{shownHan === '\n' ? ' ' : shownHan}</span>
      </span>,
    );
  }

  return (
    <div
      className="typing__line typing__line--pinyin"
      key={lineIndex}
      style={{ top: lineIndex * LINE_HEIGHT }}
      aria-hidden="true"
    >
      {nodes}
    </div>
  );
}

function TypingArea({
  target,
  displayTarget,
  status,
  cursor,
  sessionId,
  paused,
  finished,
  frameRef,
  language,
  zhMode,
  zh,
  imeInputRef,
  onImeCommit,
  onImeCompositionStart,
  onRequestFocus,
}: TypingAreaProps): ReactElement {
  // 展示按原文折行;拼音模式下引擎目标比原文长,用 owner 映射光标
  const chars = useMemo(() => splitChars(displayTarget), [displayTarget]);
  const pinyinTarget = useMemo(
    () => (zh !== null && language === 'zh' && zhMode === 'pinyin' ? buildZhTarget(zh, 'pinyin') : null),
    [zh, language, zhMode],
  );
  const starts = useMemo(() => {
    if (pinyinTarget === null) return [];
    const result = new Array<number>(chars.length).fill(-1);
    pinyinTarget.owner.forEach((charIndex, index) => {
      if (result[charIndex] === -1) result[charIndex] = index;
    });
    return result;
  }, [pinyinTarget, chars.length]);

  const viewportRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLSpanElement>(null);
  const [charsPerLine, setCharsPerLine] = useState(44);
  const [scrollTop, setScrollTop] = useState(0);
  const composingRef = useRef(false);
  const skipInputRef = useRef(false);

  // 中文多留一格给避头尾:行首是收尾标点时把它留在上一行
  const wrapLimit = language === 'zh' ? Math.max(8, charsPerLine - 1) : charsPerLine;
  const lines = useMemo(
    () => wrapChars(chars, wrapLimit, { hangingPunctuation: language === 'zh' }),
    [chars, wrapLimit, language],
  );
  const totalHeight = lines.length * LINE_HEIGHT;
  const cursorChar =
    pinyinTarget !== null
      ? (pinyinTarget.owner[Math.min(cursor, target.length)] ?? chars.length)
      : Math.min(cursor, chars.length);
  const cursorLine = findLineIndex(lines, Math.min(cursorChar, chars.length));

  // 短文本不必硬留 4 行空位;最少 3 行,最多 4 行,让折线跟得紧一点
  const frameLines = Math.min(VISIBLE_LINES, Math.max(3, lines.length));

  // 量出单个字符宽度:中文按汉字量,英文按等宽数字量
  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return undefined;

    const measure = (): void => {
      const span = measureRef.current;
      if (!span) return;
      // 用布局宽度而不是 getBoundingClientRect：body 有 zoom 时后者会被缩放，
      // 和未缩放的 clientWidth 混用会把每行字数算多，导致右侧字符被裁掉。
      const width = span.offsetWidth / 10;
      if (width <= 0) return;
      // 留 8px 余量，避免最后一个字符贴着裁切边
      const count = Math.floor((viewport.clientWidth - 8) / width);
      // 中文单字宽度约是英文的两倍,最小行字数要跟着放低,否则会横向溢出
      const minChars = language === 'zh' ? 12 : MIN_CHARS_PER_LINE;
      setCharsPerLine(Math.min(MAX_CHARS_PER_LINE, Math.max(minChars, count)));
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    return () => {
      observer.disconnect();
    };
  }, [language]);

  // 换局:滚回顶部
  useEffect(() => {
    const viewport = viewportRef.current;
    if (viewport) viewport.scrollTop = 0;
    setScrollTop(0);
  }, [sessionId]);

  // 光标换行时把当前行留在视口中间偏下,给下文留一行
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const maxScroll = Math.max(0, totalHeight - viewport.clientHeight);
    const desired = Math.max(0, Math.min(maxScroll, (cursorLine - 1) * LINE_HEIGHT));
    if (Math.abs(viewport.scrollTop - desired) > 1) {
      viewport.scrollTop = desired;
      setScrollTop(desired);
    }
  }, [cursorLine, totalHeight, charsPerLine]);

  const virtual = lines.length > VIRTUAL_THRESHOLD;
  const firstVisible = Math.floor(scrollTop / LINE_HEIGHT);
  const startLine = virtual ? Math.max(0, firstVisible - 1) : 0;
  const endLine = virtual
    ? Math.min(lines.length, startLine + VISIBLE_LINES + 2)
    : lines.length;
  const showIme = language === 'zh';
  const imeEnabled = showIme && !finished;
  const typingClasses = ['typing'];
  if (paused) typingClasses.push('typing--paused');
  if (language === 'zh') typingClasses.push('typing--zh');

  return (
    <div
      className={typingClasses.join(' ')}
      ref={frameRef}
      tabIndex={0}
      role="textbox"
      aria-readonly="true"
      aria-multiline="true"
      aria-label={language === 'zh' ? '中文打字区，直接开始输入' : '打字区，直接开始输入'}
      data-testid="typing-frame"
      style={{ '--typing-visible-lines': frameLines } as CSSProperties}
      onMouseDown={() => {
        onRequestFocus();
      }}
    >
      <div
        className="typing__viewport"
        ref={viewportRef}
        onScroll={(event) => {
          setScrollTop(event.currentTarget.scrollTop);
        }}
      >
        <span
          className={language === 'zh' ? 'typing__measure typing__measure--zh' : 'typing__measure'}
          ref={measureRef}
          aria-hidden="true"
        >
          {language === 'zh' ? '中中中中中中中中中中' : '0000000000'}
        </span>

        <div className="typing__sizer" style={{ height: totalHeight }} key={sessionId}>
          {lines.slice(startLine, endLine).map((line, offset) => {
            const lineIndex = startLine + offset;
            if (pinyinTarget !== null && zh !== null) {
              return renderPinyinLine({
                line,
                lineIndex,
                chars,
                zh,
                target,
                starts,
                status,
                cursor,
                finished,
              });
            }
            return renderLine(line, lineIndex, chars, status, cursor, cursorLine, finished);
          })}
        </div>

        {showIme ? (
          <textarea
            ref={imeInputRef}
            className={imeEnabled ? 'typing__ime' : 'typing__ime typing__ime--off'}
            data-ime-input="true"
            aria-label="输入法上屏区域"
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            tabIndex={-1}
            style={{ top: cursorLine * LINE_HEIGHT }}
            onCompositionStart={() => {
              composingRef.current = true;
              onImeCompositionStart();
            }}
            onCompositionEnd={(event) => {
              composingRef.current = false;
              skipInputRef.current = true;
              const text =
                event.data.length > 0 ? event.data : event.currentTarget.value;
              window.setTimeout(() => {
                if (imeInputRef.current) imeInputRef.current.value = '';
                skipInputRef.current = false;
              }, 0);
              if (text.length > 0) onImeCommit(text);
            }}
            onInput={(event) => {
              if (composingRef.current || skipInputRef.current) return;
              const text = event.currentTarget.value;
              if (text.length === 0) return;
              event.currentTarget.value = '';
              onImeCommit(text);
            }}
          />
        ) : null}
      </div>
    </div>
  );
}

export default memo(TypingArea);
