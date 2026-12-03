import { GAME_VERSION } from "./game/constants";
import type { GameSettings, PlayerDraft } from "./game/types";

const SETUP_KEY = "ebg:setup";

export interface SavedSetup {
  version: number;
  players: PlayerDraft[];
  settings: GameSettings;
}

/** Danh sách người chơi + cấu hình lần trước, để lần sau tạo ván nhanh hơn. */
export function loadSetup(): SavedSetup | null {
  try {
    const raw = localStorage.getItem(SETUP_KEY);
    const value = raw ? (JSON.parse(raw) as SavedSetup) : null;
    // Dữ liệu từ phiên bản cũ thì bỏ đi thay vì làm hỏng app.
    return value?.version === GAME_VERSION ? value : null;
  } catch {
    return null;
  }
}

export function saveSetup(players: PlayerDraft[], settings: GameSettings) {
  try {
    localStorage.setItem(SETUP_KEY, JSON.stringify({ version: GAME_VERSION, players, settings } satisfies SavedSetup));
    // Bản cũ từng lưu ván đang chơi ở đây, dọn đi cho sạch.
    localStorage.removeItem("ebg:game");
  } catch {
    // Bị chặn hoặc hết dung lượng: chỉ là không nhớ được thiết lập.
  }
}
