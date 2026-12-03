import { MAX_NAME_LENGTH, MAX_PLAYERS, MIN_PLAYERS, PLAYER_COLORS } from "./constants";
import type { PlayerDraft } from "./types";

const nameKey = (name: string) => name.trim().toLowerCase();

/** Lỗi theo từng dòng (null = hợp lệ). */
export function validatePlayers(drafts: PlayerDraft[]): (string | null)[] {
  return drafts.map((draft, i) => {
    const name = draft.name.trim();
    if (!name) return "Chưa nhập tên";
    if (name.length > MAX_NAME_LENGTH) return `Tên tối đa ${MAX_NAME_LENGTH} ký tự`;
    if (drafts.some((d, j) => j !== i && nameKey(d.name) === nameKey(name))) return "Tên bị trùng";
    if (drafts.some((d, j) => j !== i && d.color === draft.color)) return "Màu bị trùng";
    return null;
  });
}

export function isValidSetup(drafts: PlayerDraft[]): boolean {
  return (
    drafts.length >= MIN_PLAYERS &&
    drafts.length <= MAX_PLAYERS &&
    validatePlayers(drafts).every((e) => e === null)
  );
}

export function firstFreeColor(drafts: PlayerDraft[]): string {
  return PLAYER_COLORS.find((c) => !drafts.some((d) => d.color === c)) ?? PLAYER_COLORS[0];
}
