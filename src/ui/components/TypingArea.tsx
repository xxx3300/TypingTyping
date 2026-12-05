import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactElement, type RefObject } from 'react';

import { findLineIndex, wrapChars, type LineRange } from '../../core/lines';
import { splitChars } from '../../core/text';
import type { CharStatus } from '../../core/types';

/**
 * 虚拟滚动的打字区。
 *
 * 目标文本按「行」切开,只渲染视口附近的行。每行最多 48 个字符,
 * 上下各留 1 行 overscan,所以同时最多 8 行 × 48 = 384 个字符节点,
 * 保持在 M1 验收的 ≤400 以内。
 *
 * 行高 96、可见 4 行必须与 practice.css 里的变量保持一致。
 * 行宽由实际字体量出来,避免窄窗口下折行错位。
 */

const LINE_HEIGHT = 96;
const VISIBLE_LINES = 4;
const VIRTUAL_THRESHOLD = VISIBLE_LINES + 2;
const MIN_CHARS_PER_LINE = 24;
const MAX_CHARS_PER_LINE = 48;

export interface TypingAreaProps {
  readonly target: string;
  readonly status: readonly CharStatus[];
  readonly cursor: number;
  /** 换局时 +1,用来重置滚动并重播淡入 */
  readonly sessionId: number;
  readonly paused: boolean;
  readonly finished: boolean;
  readonly frameRef: RefObject<HTMLDivElement>;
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

function TypingArea({
  target,
  status,
  cursor,
  sessionId,
  paused,
  finished,
  frameRef,
}: TypingAreaProps): ReactElement {
  const chars = useMemo(() => splitChars(target), [target]);
  const viewportRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLSpanElement>(null);
  const [charsPerLine, setCharsPerLine] = useState(44);
  const [scrollTop, setScrollTop] = useState(0);

  const lines = useMemo(() => wrapChars(chars, charsPerLine), [chars, charsPerLine]);
  const totalHeight = lines.length * LINE_HEIGHT;
  const cursorLine = findLineIndex(lines, Math.min(cursor, chars.length));

  // 短文本不必硬留 4 行空位;最少 3 行,最多 4 行,让折线跟得紧一点
  const frameLines = Math.min(VISIBLE_LINES, Math.max(3, lines.length));

  // 量出等宽字体的单字符宽度,换算每行能放几个字符
  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return undefined;

    const measure = (): void => {
      const span = measureRef.current;
      if (!span) return;
      const width = span.getBoundingClientRect().width / 10;
      if (width <= 0) return;
      const count = Math.floor(viewport.clientWidth / width);
      setCharsPerLine(Math.min(MAX_CHARS_PER_LINE, Math.max(MIN_CHARS_PER_LINE, count)));
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    return () => {
      observer.disconnect();
    };
  }, []);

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

  return (
    <div
      className={paused ? 'typing typing--paused' : 'typing'}
      ref={frameRef}
      tabIndex={0}
      role="textbox"
      aria-readonly="true"
      aria-multiline="true"
      aria-label="打字区，直接开始输入"
      data-testid="typing-frame"
      style={{ '--typing-visible-lines': frameLines } as CSSProperties}
    >
      <div
        className="typing__viewport"
        ref={viewportRef}
        onScroll={(event) => {
          setScrollTop(event.currentTarget.scrollTop);
        }}
      >
        <span className="typing__measure" ref={measureRef} aria-hidden="true">
          0000000000
        </span>

        <div className="typing__sizer" style={{ height: totalHeight }} key={sessionId}>
          {lines
            .slice(startLine, endLine)
            .map((line, offset) =>
              renderLine(
                line,
                startLine + offset,
                chars,
                status,
                cursor,
                cursorLine,
                finished,
              ),
            )}
        </div>
      </div>
    </div>
  );
}

export default memo(TypingArea);
