import type { Level, SpecialCell } from "./types";

export const GAME_VERSION = 2;

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 10;
export const DEFAULT_PLAYERS = 4;
export const MAX_NAME_LENGTH = 20;

export const MIN_BOARD_SIZE = 30;
export const MAX_BOARD_SIZE = 60;
export const DEFAULT_BOARD_SIZE = 30;

/** Còn cách đích từ chừng này ô trở xuống thì chỉ tung 1 xúc xắc. */
export const SINGLE_DIE_DISTANCE = 6;

export const SPECIAL_RATIO = 0.2;
export const SPECIAL_STEPS = 2;

export const ANSWER_TIME_LIMIT = 60;

export const LOG_LIMIT = 12;

export const LEVELS: Level[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

export const PLAYER_COLORS = [
  "#ef4444",
  "#3b82f6",
  "#22c55e",
  "#eab308",
  "#a855f7",
  "#f97316",
  "#ec4899",
  "#14b8a6",
  "#6b7280",
  "#78350f",
];

export const SPECIAL_KINDS: SpecialCell[] = ["forward", "back", "skip", "extra"];

export const SPECIAL_INFO: Record<SpecialCell, { icon: string; label: string }> = {
  forward: { icon: "⏩", label: "Tiến thêm 2 ô" },
  back: { icon: "⏪", label: "Lùi 2 ô" },
  skip: { icon: "⛔", label: "Mất lượt kế tiếp" },
  extra: { icon: "🔁", label: "Được thêm 1 lượt" },
};
