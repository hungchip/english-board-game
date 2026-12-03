export type Level = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";

export type QuestionType =
  | "translate_en_vi"
  | "translate_vi_en"
  | "multiple_choice"
  | "fill_blank"
  | "reorder"
  | "listening"
  | "picture"
  /** Viết lại câu / ghép câu: tự gõ, người chơi xác nhận. */
  | "rewrite";

export interface Question {
  id: string;
  type: QuestionType;
  level: Level;
  topic: string;
  /**
   * Đề bài. Với fill_blank chứa "___" ở chỗ cần điền; nhiều chỗ trống thì đáp án
   * ghi lần lượt, cách nhau bởi " / " (vd "drinks / is drinking").
   */
  prompt: string;
  /** Các đáp án được chấp nhận (hoặc đáp án tham khảo với dạng người chơi tự xác nhận). */
  answers: string[];
  options?: string[];
  /** reorder: các từ đã xáo trộn. */
  words?: string[];
  /** listening: câu để trình duyệt đọc. */
  audioText?: string;
  /** picture: emoji. */
  image?: string;
  /** Giải thích ngắn hiện ở màn kết quả (không bắt buộc). */
  explanation?: string;
}

export type SpecialCell = "forward" | "back" | "skip" | "extra";

export type WrongAnswerMode = "stay" | "back";

export interface GameSettings {
  boardSize: number;
  wrongMode: WrongAnswerMode;
  timerEnabled: boolean;
  /** Rỗng = "Ngẫu nhiên" (mọi chủ đề). */
  topics: string[];
  /** Rỗng = tất cả trình độ. */
  levels: Level[];
  soundOn: boolean;
}

export interface PlayerDraft {
  name: string;
  color: string;
}

export interface Player {
  id: string;
  name: string;
  color: string;
  position: number;
  doubleStreak: number;
  bestStreak: number;
  skipNext: boolean;
  correct: number;
  wrong: number;
}

export type Phase =
  | { kind: "awaitRoll" }
  | { kind: "overshoot"; dice: number[]; needed: number }
  | {
      kind: "question";
      dice: number[];
      steps: number;
      questionId: string;
      startedAt: number;
    }
  | {
      kind: "result";
      dice: number[];
      steps: number;
      questionId: string;
      correct: boolean;
      answer: string;
      timedOut: boolean;
      passed?: boolean;
    }
  | { kind: "finished"; winnerId: string };

export interface GameState {
  version: number;
  id: string;
  settings: GameSettings;
  /** Đã xếp theo thứ tự lượt. */
  players: Player[];
  current: number;
  specialCells: Record<number, SpecialCell>;
  usedQuestionIds: string[];
  phase: Phase;
  /** Mốc thời gian (ms) bắt đầu ván và lúc có người về đích. */
  startedAt: number;
  finishedAt: number | null;
  lastRoll: number[] | null;
  /**
   * Ô đặc biệt quân vừa dừng ở lượt vừa kết thúc: at = vị trí ô đó (trước khi ⏩/⏪ đẩy đi);
   * applied = false khi ⏩ bị bỏ qua vì vượt đích.
   */
  lastEffect: { cell: SpecialCell; at: number; applied: boolean } | null;
  /** Mới nhất ở đầu. */
  log: string[];
}

export interface AnswerResult {
  correct: boolean;
  answer: string;
  timedOut: boolean;
  /** Bỏ lượt khi đang làm bài: tính như trả lời sai. */
  passed?: boolean;
}
