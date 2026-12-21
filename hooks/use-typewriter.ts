import { useCallback, useEffect, useRef } from "react";

const TICK_MS = 16;
const CHARS_PER_TICK = 3;

/** Hiện dần văn bản AI để người dùng thấy nội dung vừa được điền vào. */
export function useTypewriter(onText: (text: string) => void) {
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const stop = useCallback(() => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  }, []);

  const type = useCallback(
    (text: string) => {
      stop();
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        onText(text);
        return;
      }
      let length = 0;
      timer.current = setInterval(() => {
        length += CHARS_PER_TICK;
        onText(text.slice(0, length));
        if (length >= text.length) stop();
      }, TICK_MS);
    },
    [onText, stop],
  );

  useEffect(() => stop, [stop]);

  return { type, stop };
}
