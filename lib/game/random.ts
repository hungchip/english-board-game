/** Trả về số trong [0, 1), giống Math.random. Truyền từ ngoài vào để test được. */
export type Rng = () => number;

export function randInt(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

export function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randInt(rng, 0, i);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function rollDice(count: number, rng: Rng): number[] {
  return Array.from({ length: count }, () => randInt(rng, 1, 6));
}
