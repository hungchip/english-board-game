import { describe, expect, it } from "vitest";
import { continueTurn, currentPlayer, passTurn, roll, startGame, submitAnswer } from "./engine";
import type { GameSettings, GameState, Player, Question } from "./types";

const settings: GameSettings = {
  boardSize: 30,
  wrongMode: "stay",
  timerEnabled: true,
  topics: [],
  levels: [],
  soundOn: false,
};

const bank: Question[] = (["A1", "A2", "B1", "B2", "C1", "C2"] as const).map((level, i) => ({
  id: `q${i}`,
  type: "multiple_choice",
  level,
  topic: "shopping",
  prompt: "?",
  options: ["a", "b", "c", "d"],
  answers: ["a"],
}));

const zero = () => 0;
const NOW = 1_000_000;

function newGame(overrides: Partial<GameSettings> = {}): GameState {
  const state = startGame(
    [
      { name: "An", color: "#ef4444" },
      { name: "Bình", color: "#3b82f6" },
      { name: "Chi", color: "#22c55e" },
    ],
    { ...settings, ...overrides },
    zero,
    NOW,
  );
  return { ...state, specialCells: {} };
}

function patchCurrent(state: GameState, patch: Partial<Player>): GameState {
  return {
    ...state,
    players: state.players.map((p, i) => (i === state.current ? { ...p, ...patch } : p)),
  };
}

function playTurn(state: GameState, dice: number[], correct: boolean): GameState {
  const asked = roll(state, dice, bank, zero, 0);
  if (asked.phase.kind !== "question") return continueTurn(asked, NOW);
  return continueTurn(submitAnswer(asked, { correct, answer: "", timedOut: false }), NOW);
}

function levelAsked(state: GameState): string {
  if (state.phase.kind !== "question") throw new Error("không có câu hỏi");
  const id = state.phase.questionId;
  return bank.find((q) => q.id === id)!.level;
}

describe("startGame", () => {
  it("ghi mốc bắt đầu, chưa có mốc kết thúc", () => {
    const state = newGame();
    expect(state.startedAt).toBe(NOW);
    expect(state.finishedAt).toBeNull();
  });

  it("xáo thứ tự lượt và bắt đầu ở START", () => {
    const state = newGame();
    expect(state.players).toHaveLength(3);
    expect(state.players.every((p) => p.position === 0)).toBe(true);
    expect(state.phase.kind).toBe("awaitRoll");
  });

  it("từ chối tên trùng", () => {
    expect(() =>
      startGame(
        [
          { name: "An", color: "#ef4444" },
          { name: " an ", color: "#3b82f6" },
        ],
        settings,
        zero,
        NOW,
      ),
    ).toThrow();
  });
});

describe("di chuyển", () => {
  it("trả lời đúng thì đi đúng tổng 2 xúc xắc và chuyển lượt", () => {
    const state = newGame();
    const first = currentPlayer(state).id;
    const next = playTurn(state, [3, 4], true);
    expect(next.players.find((p) => p.id === first)!.position).toBe(7);
    expect(next.current).toBe(1);
  });

  it("trả lời sai thì đứng yên ở chế độ mặc định", () => {
    const state = patchCurrent(newGame(), { position: 10 });
    const next = playTurn(state, [3, 4], false);
    expect(next.players[0].position).toBe(10);
  });

  it("trả lời sai thì lùi ở chế độ lùi, không lùi quá START", () => {
    const state = patchCurrent(newGame({ wrongMode: "back" }), { position: 5 });
    expect(playTurn(state, [3, 4], false).players[0].position).toBe(0);
    const far = patchCurrent(newGame({ wrongMode: "back" }), { position: 15 });
    expect(playTurn(far, [3, 4], false).players[0].position).toBe(8);
  });

  it("còn ≤ 6 ô thì phải tung 1 xúc xắc", () => {
    const state = patchCurrent(newGame(), { position: 24 });
    expect(() => roll(state, [1, 1], bank, zero, 0)).toThrow();
    expect(roll(state, [6], bank, zero, 0).phase.kind).toBe("question");
    const far = patchCurrent(newGame(), { position: 23 });
    expect(() => roll(far, [6], bank, zero, 0)).toThrow();
  });

  it("vượt đích thì thông báo, không hỏi, không đi", () => {
    const state = patchCurrent(newGame(), { position: 20 });
    const rolled = roll(state, [6, 5], bank, zero, 0);
    expect(rolled.phase).toEqual({ kind: "overshoot", dice: [6, 5], needed: 10 });
    const next = continueTurn(rolled, NOW);
    expect(next.players[0].position).toBe(20);
    expect(next.current).toBe(1);
  });

  it("về đúng đích thì thắng", () => {
    const state = patchCurrent(newGame(), { position: 26 });
    const next = playTurn(state, [4], true);
    expect(next.phase).toEqual({ kind: "finished", winnerId: state.players[0].id });
    expect(next.finishedAt).toBe(NOW);
  });
});

describe("bỏ lượt", () => {
  it("trước khi tung: chuyển lượt, giữ vị trí, chuỗi và thống kê", () => {
    const state = patchCurrent(newGame(), { position: 5, doubleStreak: 2 });
    const next = passTurn(state);
    expect(next.current).toBe(1);
    expect(next.players[0]).toMatchObject({ position: 5, doubleStreak: 2, correct: 0, wrong: 0 });
    expect(next.log[0]).toContain("bỏ lượt");
  });

  it("khi đang làm bài: tính như trả lời sai", () => {
    const state = patchCurrent(newGame({ wrongMode: "back" }), { position: 10, doubleStreak: 1 });
    const asked = roll(state, [2, 2], bank, zero, 0);
    const next = continueTurn(submitAnswer(asked, { correct: false, answer: "", timedOut: false, passed: true }), NOW);
    expect(next.players[0]).toMatchObject({ position: 6, doubleStreak: 0, wrong: 1 });
  });

  it("chỉ bỏ lượt được trước khi tung", () => {
    const asked = roll(newGame(), [1, 2], bank, zero, 0);
    expect(passTurn(asked)).toBe(asked);
  });
});

describe("chuỗi đôi và trình độ", () => {
  it("không ra đôi → A1–A2, đôi lần 1 → B1–B2", () => {
    const state = newGame();
    expect(["A1", "A2"]).toContain(levelAsked(roll(state, [1, 2], bank, zero, 0)));
    expect(["B1", "B2"]).toContain(levelAsked(roll(state, [3, 3], bank, zero, 0)));
  });

  it("đôi liên tiếp qua các lượt của cùng người tăng trình độ", () => {
    let state = patchCurrent(newGame(), { doubleStreak: 1 });
    expect(["B2", "C1"]).toContain(levelAsked(roll(state, [2, 2], bank, zero, 0)));
    state = patchCurrent(newGame(), { doubleStreak: 2 });
    expect(["C1", "C2"]).toContain(levelAsked(roll(state, [5, 5], bank, zero, 0)));
    state = patchCurrent(newGame(), { doubleStreak: 5 });
    expect(["C1", "C2"]).toContain(levelAsked(roll(state, [5, 5], bank, zero, 0)));
  });

  it("ra đôi và trả lời đúng thì giữ chuỗi; ra không đôi thì mất chuỗi", () => {
    const state = newGame();
    const id = currentPlayer(state).id;
    const after = playTurn(state, [2, 2], true);
    expect(after.players.find((p) => p.id === id)!.doubleStreak).toBe(1);
    const reset = playTurn(patchCurrent(newGame(), { doubleStreak: 2 }), [1, 2], true);
    expect(reset.players[0].doubleStreak).toBe(0);
  });

  it("trả lời sai thì mất chuỗi", () => {
    const after = playTurn(newGame(), [2, 2], false);
    expect(after.players[0].doubleStreak).toBe(0);
  });

  it("lượt vượt đích giữ nguyên chuỗi", () => {
    const state = patchCurrent(newGame(), { position: 20, doubleStreak: 2 });
    const after = playTurn(state, [6, 6], true);
    expect(after.players[0].doubleStreak).toBe(2);
  });

  it("lượt tung 1 xúc xắc làm mất chuỗi", () => {
    const state = patchCurrent(newGame(), { position: 25, doubleStreak: 2 });
    const after = playTurn(state, [2], true);
    expect(after.players[0].doubleStreak).toBe(0);
  });
});

describe("chọn trình độ", () => {
  it("chỉ rút câu trong các trình độ đã chọn, kể cả khi ra đôi", () => {
    const state = { ...newGame({ levels: ["A1", "A2"] }) };
    expect(["A1", "A2"]).toContain(levelAsked(roll(state, [3, 3], bank, zero, 0)));
    const hard = patchCurrent(newGame({ levels: ["C2"] }), { doubleStreak: 0 });
    expect(levelAsked(roll(hard, [1, 2], bank, zero, 0))).toBe("C2");
  });
});

describe("ô đặc biệt", () => {
  function onCell(
    kind: GameState["specialCells"][number],
    from = 0,
    wrongMode: "stay" | "back" = "stay",
  ): GameState {
    const state = patchCurrent(newGame({ wrongMode }), { position: from });
    return { ...state, specialCells: { 7: kind } };
  }

  it("⏩ tiến thêm 2 ô, không gây hiệu ứng nối tiếp", () => {
    const state = { ...onCell("forward"), specialCells: { 7: "forward" as const, 9: "back" as const } };
    expect(playTurn(state, [3, 4], true).players[0].position).toBe(9);
  });

  it("⏪ lùi 2 ô", () => {
    expect(playTurn(onCell("back"), [3, 4], true).players[0].position).toBe(5);
  });

  it("ghi lại ô dừng chân để quân đi tới ô đặc biệt trước rồi mới tiến/lùi", () => {
    const back = playTurn(onCell("back"), [3, 4], true);
    expect(back.lastEffect).toEqual({ cell: "back", at: 7, applied: true });
    expect(back.players[0].position).toBe(5);
    const fwd = playTurn(onCell("forward"), [3, 4], true);
    expect(fwd.lastEffect).toEqual({ cell: "forward", at: 7, applied: true });
    expect(fwd.players[0].position).toBe(9);
  });

  it("⛔ mất lượt kế tiếp, bộ đếm chuỗi giữ nguyên", () => {
    let state = onCell("skip");
    state = patchCurrent(state, { doubleStreak: 0 });
    state = playTurn(state, [3, 3], false); // sai → không dừng ở ô 7
    expect(state.players[0].skipNext).toBe(false);

    state = onCell("skip");
    const a = currentPlayer(state).id;
    state = playTurn(state, [3, 4], true);
    expect(state.players[0].skipNext).toBe(true);
    state = playTurn(state, [1, 2], true); // người 2
    state = playTurn(state, [1, 2], true); // người 3 → bỏ qua người 1
    expect(currentPlayer(state).id).toBe(state.players[1].id);
    expect(state.players.find((p) => p.id === a)!.skipNext).toBe(false);
    expect(state.log.some((l) => l.includes("mất lượt"))).toBe(true);
  });

  it("🔁 được thêm 1 lượt ngay", () => {
    const state = playTurn(onCell("extra"), [3, 4], true);
    expect(state.current).toBe(0);
    expect(state.phase.kind).toBe("awaitRoll");
  });

  it("kích hoạt cả khi bị lùi tới ô đặc biệt", () => {
    const state = onCell("back", 14, "back");
    expect(playTurn(state, [3, 4], false).players[0].position).toBe(5);
  });

  it("⏩ vượt đích thì bỏ qua hiệu ứng", () => {
    const state = { ...patchCurrent(newGame(), { position: 25 }), specialCells: { 29: "forward" as const } };
    expect(playTurn(state, [4], true).players[0].position).toBe(29);
  });

  it("⏩ tới đúng đích thì thắng", () => {
    const state = { ...patchCurrent(newGame(), { position: 25 }), specialCells: { 28: "forward" as const } };
    const next = playTurn(state, [3], true);
    expect(next.phase.kind).toBe("finished");
    expect(next.lastEffect).toEqual({ cell: "forward", at: 28, applied: true });
  });

  it("ghi lại ô đặc biệt vừa kích hoạt để hiện popup", () => {
    expect(playTurn(onCell("skip"), [3, 4], true).lastEffect).toEqual({ cell: "skip", at: 7, applied: true });
    expect(playTurn(onCell("skip"), [1, 2], true).lastEffect).toBeNull();
    const ignored = { ...patchCurrent(newGame(), { position: 25 }), specialCells: { 29: "forward" as const } };
    expect(playTurn(ignored, [4], true).lastEffect).toEqual({ cell: "forward", at: 29, applied: false });
  });
});
