import { LEVELS } from "./constants";
import { randInt, type Rng } from "./random";
import type { Level, Question } from "./types";

/** Chuỗi đôi → khoảng trình độ câu hỏi. */
export function levelBand(streak: number): Level[] {
  if (streak <= 0) return ["A1", "A2"];
  if (streak === 1) return ["B1", "B2"];
  if (streak === 2) return ["B2", "C1"];
  return ["C1", "C2"];
}

function distanceToBand(level: Level, band: Level[]): number {
  const index = LEVELS.indexOf(level);
  return Math.min(...band.map((l) => Math.abs(LEVELS.indexOf(l) - index)));
}

/** Câu thuộc các chủ đề và trình độ đã chọn (mảng rỗng = không lọc theo tiêu chí đó). */
export function filterQuestions(bank: Question[], topics: string[], levels: Level[]): Question[] {
  return bank.filter(
    (q) => (!topics.length || topics.includes(q.topic)) && (!levels.length || levels.includes(q.level)),
  );
}

/**
 * Rút ngẫu nhiên 1 câu trong các chủ đề + trình độ đã chọn, không lặp lại cho tới khi
 * dùng hết; ưu tiên đúng khoảng trình độ của chuỗi đôi, thiếu thì lấy trình độ gần nhất.
 */
export function pickQuestion(
  bank: Question[],
  options: { topics: string[]; levels?: Level[]; used: string[]; band: Level[] },
  rng: Rng,
): { question: Question; used: string[] } {
  if (bank.length === 0) throw new Error("Ngân hàng câu hỏi đang trống");

  // Tổ hợp không có câu nào (màn tạo ván đã chặn) thì nới dần: bỏ lọc trình độ, rồi bỏ lọc chủ đề.
  let candidates = filterQuestions(bank, options.topics, options.levels ?? []);
  if (candidates.length === 0) candidates = filterQuestions(bank, options.topics, []);
  if (candidates.length === 0) candidates = bank;

  let used = options.used;
  let unused = candidates.filter((q) => !used.includes(q.id));
  if (unused.length === 0) {
    const candidateIds = new Set(candidates.map((q) => q.id));
    used = used.filter((id) => !candidateIds.has(id));
    unused = candidates;
  }

  const best = Math.min(...unused.map((q) => distanceToBand(q.level, options.band)));
  const pool = unused.filter((q) => distanceToBand(q.level, options.band) === best);
  const question = pool[randInt(rng, 0, pool.length - 1)];
  return { question, used: [...used, question.id] };
}
