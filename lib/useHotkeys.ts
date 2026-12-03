import { useEffect, useRef } from "react";

/**
 * Enter = hành động chính, Esc = huỷ/đóng. Truyền undefined để tắt phím đó.
 * Khi có onEnter, Enter luôn chạy onEnter (kể cả lúc đang focus vào một nút khác),
 * nên ô nhập trong cùng màn hình không cần tự bắt Enter nữa.
 */
export function useHotkeys({
  onEnter,
  onEscape,
  idleOnly = false,
}: {
  onEnter?: () => void;
  onEscape?: () => void;
  /** Chỉ bắt phím khi không focus vào nút/ô nhập nào (để Enter trên nút đó vẫn bấm đúng nút). */
  idleOnly?: boolean;
}) {
  const handlers = useRef({ onEnter, onEscape });
  useEffect(() => {
    handlers.current = { onEnter, onEscape };
  });

  const hasEnter = Boolean(onEnter);
  const hasEscape = Boolean(onEscape);
  useEffect(() => {
    if (!hasEnter && !hasEscape) return;
    function onKeyDown(e: KeyboardEvent) {
      // Bỏ qua phím giữ lâu và lúc bộ gõ tiếng Việt đang ghép chữ.
      if (e.repeat || e.isComposing) return;
      if (idleOnly && (e.target as Element | null)?.closest?.("button, a, input, select, textarea")) return;
      const { onEnter, onEscape } = handlers.current;
      if (e.key === "Enter" && onEnter) {
        e.preventDefault();
        onEnter();
      } else if (e.key === "Escape" && onEscape) {
        e.preventDefault();
        onEscape();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [hasEnter, hasEscape, idleOnly]);
}
