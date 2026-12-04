import { useEffect, useRef, useState, type ReactElement } from 'react';

/**
 * 角色图片交叉淡入:
 * 旧图保留 380ms 淡出,新图淡入,避免直接换 src 的闪断感。
 * 只负责视觉,尺寸由父容器决定。
 */
export interface CrossfadeImageProps {
  readonly src: string;
  readonly alt?: string;
}

export default function CrossfadeImage({ src, alt = '' }: CrossfadeImageProps): ReactElement {
  const [current, setCurrent] = useState(src);
  const [previous, setPrevious] = useState<string | null>(null);
  const currentRef = useRef(src);

  useEffect(() => {
    if (src === currentRef.current) return undefined;

    const old = currentRef.current;
    currentRef.current = src;
    setPrevious(old);
    setCurrent(src);

    const timer = window.setTimeout(() => {
      setPrevious(null);
    }, 380);

    return () => {
      window.clearTimeout(timer);
    };
  }, [src]);

  return (
    <span className="character-image">
      {previous ? (
        <img
          className="character-image__layer character-image__layer--out"
          src={previous}
          alt=""
          aria-hidden="true"
          draggable={false}
        />
      ) : null}
      <img
        className="character-image__layer character-image__layer--in"
        src={current}
        alt={alt}
        draggable={false}
        key={current}
      />
    </span>
  );
}
