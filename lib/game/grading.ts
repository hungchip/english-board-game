import type { Question } from "./types";

export function normalizeAnswer(text: string): string {
  return text
    .normalize("NFC")
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/\s+/g, " ")
    // Câu nhiều chỗ trống: "drinks/is drinking" = "drinks / is drinking".
    .replace(/\s*\/\s*/g, " / ")
    .trim()
    .replace(/[.!?,;:]+$/, "")
    .trim();
}

/** Dạng có đáp án cố định thì máy chấm; dạng tự gõ tự do thì người chơi xác nhận. */
export function isAutoGraded(question: Question): boolean {
  switch (question.type) {
    case "multiple_choice":
    case "fill_blank":
    case "reorder":
      return true;
    case "listening":
      return Boolean(question.options?.length);
    default:
      return false;
  }
}

export function gradeAnswer(question: Question, answer: string): boolean {
  const given = normalizeAnswer(answer);
  return question.answers.some((a) => normalizeAnswer(a) === given);
}
