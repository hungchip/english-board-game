import { useSyncExternalStore } from "react";
import type { GameState } from "./game/types";

// Ván đang chơi chỉ nằm trong bộ nhớ, không lưu lại: tải lại trang là mất ván.
// Next.js giữ các trang đã ghé qua ở trạng thái ẩn (Activity) thay vì gỡ đi, nên
// mọi trang đọc ván qua store dùng chung này để luôn thấy bản mới nhất.
let current: GameState | null = null;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useCurrentGame(): GameState | null {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => null,
  );
}

export function setCurrentGame(state: GameState) {
  current = state;
  listeners.forEach((l) => l());
}
