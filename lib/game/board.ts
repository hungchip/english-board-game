import { SINGLE_DIE_DISTANCE, SPECIAL_KINDS, SPECIAL_RATIO } from "./constants";
import { randInt, shuffle, type Rng } from "./random";
import type { SpecialCell } from "./types";

/** Ô đặc biệt nằm ở 2..size-2, không sát START (0) và FINISH (size). */
export function generateSpecialCells(size: number, rng: Rng): Record<number, SpecialCell> {
  const candidates: number[] = [];
  for (let i = 2; i <= size - 2; i++) candidates.push(i);
  const count = Math.round(size * SPECIAL_RATIO);
  const cells: Record<number, SpecialCell> = {};
  for (const index of shuffle(candidates, rng).slice(0, count)) {
    cells[index] = SPECIAL_KINDS[randInt(rng, 0, SPECIAL_KINDS.length - 1)];
  }
  return cells;
}

export interface CellPosition {
  row: number;
  col: number;
}

// Phải, xuống, trái, lên: rẽ phải = sang hướng kế tiếp.
const DIRECTIONS = [
  [0, 1],
  [1, 0],
  [0, -1],
  [-1, 0],
];

/**
 * Đường xoắn ốc theo chiều kim đồng hồ từ góc trên trái vào giữa lưới side × side.
 * Một ô chỉ được đi vào khi không chạm ô nào đã đi (trừ ô vừa rời), nhờ vậy giữa
 * các vòng luôn có một hàng/cột trống.
 */
export function spiralPath(side: number): CellPosition[] {
  const visited = new Set<string>(["0,0"]);
  const path: CellPosition[] = [{ row: 0, col: 0 }];
  const canEnter = (row: number, col: number, from: CellPosition) =>
    row >= 0 &&
    col >= 0 &&
    row < side &&
    col < side &&
    !visited.has(`${row},${col}`) &&
    DIRECTIONS.every(([dr, dc]) => {
      const r = row + dr;
      const c = col + dc;
      return (r === from.row && c === from.col) || !visited.has(`${r},${c}`);
    });

  let direction = 0;
  for (;;) {
    const from = path[path.length - 1];
    const next = [direction, (direction + 1) % 4].find((d) =>
      canEnter(from.row + DIRECTIONS[d][0], from.col + DIRECTIONS[d][1], from),
    );
    if (next === undefined) return path;
    direction = next;
    const cell = { row: from.row + DIRECTIONS[next][0], col: from.col + DIRECTIONS[next][1] };
    visited.add(`${cell.row},${cell.col}`);
    path.push(cell);
  }
}

/** Lưới vuông nhỏ nhất (cạnh lẻ) đủ chỗ cho START + size ô; FINISH nằm phía trong. */
export function spiralLayout(size: number): { side: number; cells: CellPosition[] } {
  for (let side = 3; ; side += 2) {
    const path = spiralPath(side);
    if (path.length >= size + 1) return { side, cells: path.slice(0, size + 1) };
  }
}

export function diceCountFor(position: number, size: number): number {
  return size - position <= SINGLE_DIE_DISTANCE ? 1 : 2;
}

export function isDouble(dice: number[]): boolean {
  return dice.length === 2 && dice[0] === dice[1];
}
