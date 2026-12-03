import { describe, expect, it } from "vitest";
import raw from "../../data/questions.json";
import { TOPICS } from "../../data/topics";
import { formatDuration } from "../format";
import { generateSpecialCells, spiralLayout } from "./board";
import { LEVELS } from "./constants";
import { gradeAnswer, isAutoGraded, normalizeAnswer } from "./grading";
import { pickQuestion } from "./questions";
import type { Question } from "./types";

const QUESTIONS = raw as Question[];
const zero = () => 0;
const ALLOWED_FIELDS = ["id", "type", "level", "topic", "prompt", "answers", "options", "words", "audioText", "image", "explanation"];

const q = (id: string, level: Question["level"], topic = "shopping"): Question => ({
  id,
  type: "fill_blank",
  level,
  topic,
  prompt: "___",
  answers: ["x"],
});

describe("pickQuestion", () => {
  const bank = [q("a1", "A1"), q("b1", "B1"), q("c1", "C1", "health")];

  it("ưu tiên đúng trình độ", () => {
    expect(pickQuestion(bank, { topics: [], used: [], band: ["B1", "B2"] }, zero).question.id).toBe("b1");
  });

  it("thiếu thì lấy trình độ gần nhất", () => {
    const { question } = pickQuestion(bank, { topics: [], used: ["a1"], band: ["A1", "A2"] }, zero);
    expect(question.id).toBe("b1");
  });


  it("lọc theo chủ đề đã chọn", () => {
    const { question } = pickQuestion(bank, { topics: ["health"], used: [], band: ["A1", "A2"] }, zero);
    expect(question.id).toBe("c1");
  });

  it("lọc theo trình độ đã chọn; tổ hợp rỗng thì nới bỏ lọc trình độ", () => {
    expect(pickQuestion(bank, { topics: [], levels: ["C1"], used: [], band: ["A1", "A2"] }, zero).question.id).toBe("c1");
    // Chủ đề "health" không có câu A1 → bỏ lọc trình độ, vẫn trong chủ đề.
    expect(pickQuestion(bank, { topics: ["health"], levels: ["A1"], used: [], band: ["A1", "A2"] }, zero).question.id).toBe("c1");
  });

  it("không lặp lại cho tới khi dùng hết", () => {
    let used: string[] = [];
    const seen = new Set<string>();
    for (let i = 0; i < 3; i++) {
      const picked = pickQuestion(bank, { topics: [], used, band: ["A1", "A2"] }, zero);
      seen.add(picked.question.id);
      used = picked.used;
    }
    expect(seen.size).toBe(3);
    const again = pickQuestion(bank, { topics: [], used, band: ["A1", "A2"] }, zero);
    expect(again.question.id).toBe("a1");
    expect(again.used).toEqual(["a1"]);
  });
});

describe("formatDuration", () => {
  it("mm:ss dưới 1 giờ, h:mm:ss từ 1 giờ", () => {
    expect(formatDuration(0)).toBe("00:00");
    expect(formatDuration(75_999)).toBe("01:15");
    expect(formatDuration(3_723_000)).toBe("1:02:03");
  });
});

describe("grading", () => {
  it("chuẩn hoá hoa thường, khoảng trắng, dấu câu cuối", () => {
    expect(normalizeAnswer("  How MUCH   is this shirt? ")).toBe("how much is this shirt");
    expect(normalizeAnswer("I’m")).toBe("i'm");
  });

  it("câu nhiều chỗ trống: không phân biệt khoảng trắng quanh dấu /", () => {
    const multi: Question = { ...q("m", "B1"), prompt: "He ___ tea, but today he ___ coffee.", answers: ["drinks / is drinking"] };
    expect(gradeAnswer(multi, "drinks/is drinking")).toBe(true);
    expect(gradeAnswer(multi, " Drinks /  is drinking ")).toBe(true);
    expect(gradeAnswer(multi, "is drinking / drinks")).toBe(false);
  });

  it("chấm theo danh sách đáp án", () => {
    expect(gradeAnswer(q("x", "A1"), " X ")).toBe(true);
    expect(gradeAnswer(q("x", "A1"), "y")).toBe(false);
  });
});

describe("generateSpecialCells", () => {
  it("khoảng 20% số ô, không sát START/FINISH", () => {
    const cells = generateSpecialCells(30, Math.random);
    const indexes = Object.keys(cells).map(Number);
    expect(indexes).toHaveLength(6);
    expect(indexes.every((i) => i >= 2 && i <= 28)).toBe(true);
  });
});

describe("spiralLayout", () => {
  it("30 ô vừa khít lưới 7 × 7", () => {
    const { side, cells } = spiralLayout(30);
    expect(side).toBe(7);
    expect(cells).toHaveLength(31);
    expect(cells[0]).toEqual({ row: 0, col: 0 });
  });

  it.each([30, 41, 50, 60])("%i ô: đi liền mạch, các vòng cách nhau một ô trống", (size) => {
    const { side, cells } = spiralLayout(size);
    expect(cells).toHaveLength(size + 1);
    const adjacent = (a: (typeof cells)[number], b: (typeof cells)[number]) =>
      Math.abs(a.row - b.row) + Math.abs(a.col - b.col) === 1;
    cells.forEach((cell, i) => {
      expect(cell.row).toBeLessThan(side);
      expect(cell.col).toBeLessThan(side);
      if (i > 0) expect(adjacent(cell, cells[i - 1])).toBe(true);
      // Chỉ chạm ô liền trước và liền sau trên đường đi.
      cells.forEach((other, j) => {
        if (Math.abs(i - j) > 1) expect(adjacent(cell, other)).toBe(false);
      });
    });
  });
});

describe("data/questions.json", () => {
  it("id không trùng", () => {
    expect(new Set(QUESTIONS.map((x) => x.id)).size).toBe(QUESTIONS.length);
  });

  it("mỗi chủ đề có câu hỏi", () => {
    const used = new Set(QUESTIONS.map((x) => x.topic));
    expect(TOPICS.filter((t) => !used.has(t.id)).map((t) => t.id)).toEqual([]);
  });

  it("phủ đủ 8 dạng bài và 6 trình độ", () => {
    expect(new Set(QUESTIONS.map((x) => x.type)).size).toBe(8);
    expect(new Set(QUESTIONS.map((x) => x.level)).size).toBe(6);
  });

  it.each(QUESTIONS.map((x) => [x.id, x] as const))("%s đúng cấu trúc", (_, question) => {
    expect(LEVELS).toContain(question.level);
    // Chỉ cần: đề bài, dạng bài, trình độ, đáp án (+ dữ liệu riêng của từng dạng).
    expect(question.prompt).toBeTruthy();
    expect(TOPICS.map((t) => t.id)).toContain(question.topic);
    if (question.type === "fill_blank") {
      // Nhiều chỗ trống: mỗi đáp án ghi đủ các phần, cách nhau bởi " / ".
      const blanks = question.prompt.split("___").length - 1;
      expect(blanks).toBeGreaterThan(0);
      for (const a of question.answers) expect(a.split("/")).toHaveLength(blanks);
    }
    if (question.options) expect(new Set(question.options).size).toBe(4);
    expect(Object.keys(question).every((k) => ALLOWED_FIELDS.includes(k))).toBe(true);
    expect(question.answers.length).toBeGreaterThan(0);
    if (question.options) {
      expect(question.options).toHaveLength(4);
      expect(question.options).toContain(question.answers[0]);
    }
    switch (question.type) {
      case "multiple_choice":
        expect(question.options).toBeDefined();
        break;
      case "fill_blank":
        expect(question.prompt).toContain("___");
        break;
      case "reorder": {
        const words = question.words!.join(" ").split(" ").sort();
        expect(words).toEqual(question.answers[0].split(" ").sort());
        expect(gradeAnswer(question, question.answers[0])).toBe(true);
        break;
      }
      case "listening":
        expect(question.audioText).toBeTruthy();
        break;
      case "picture":
        expect(question.image).toBeTruthy();
        break;
    }
    if (isAutoGraded(question) && question.options) {
      expect(gradeAnswer(question, question.answers[0])).toBe(true);
    }
  });
});
