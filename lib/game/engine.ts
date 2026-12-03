import { diceCountFor, generateSpecialCells, isDouble } from "./board";
import { GAME_VERSION, LOG_LIMIT, SPECIAL_INFO, SPECIAL_STEPS } from "./constants";
import { levelBand, pickQuestion } from "./questions";
import { shuffle, type Rng } from "./random";
import { isValidSetup } from "./setup";
import type { AnswerResult, GameSettings, GameState, Player, PlayerDraft, Question } from "./types";

function withLog(state: GameState, ...messages: string[]): GameState {
  return { ...state, log: [...messages.reverse(), ...state.log].slice(0, LOG_LIMIT) };
}

function updatePlayer(players: Player[], index: number, patch: Partial<Player>): Player[] {
  return players.map((p, i) => (i === index ? { ...p, ...patch } : p));
}

export function currentPlayer(state: GameState): Player {
  return state.players[state.current];
}

export function startGame(drafts: PlayerDraft[], settings: GameSettings, rng: Rng, now: number): GameState {
  if (!isValidSetup(drafts)) throw new Error("Danh sách người chơi không hợp lệ");
  const players = drafts.map<Player>((d, i) => ({
    id: `p${i}`,
    name: d.name.trim(),
    color: d.color,
    position: 0,
    doubleStreak: 0,
    bestStreak: 0,
    skipNext: false,
    correct: 0,
    wrong: 0,
  }));
  const ordered = shuffle(players, rng);
  return {
    version: GAME_VERSION,
    id: Math.floor(rng() * 2 ** 32).toString(36),
    settings,
    players: ordered,
    current: 0,
    specialCells: generateSpecialCells(settings.boardSize, rng),
    usedQuestionIds: [],
    phase: { kind: "awaitRoll" },
    startedAt: now,
    finishedAt: null,
    lastRoll: null,
    lastEffect: null,
    log: [`Thứ tự lượt: ${ordered.map((p) => p.name).join(" → ")}`],
  };
}

export function roll(
  state: GameState,
  dice: number[],
  bank: Question[],
  rng: Rng,
  now: number,
): GameState {
  if (state.phase.kind !== "awaitRoll") return state;
  const player = currentPlayer(state);
  const size = state.settings.boardSize;
  if (dice.length !== diceCountFor(player.position, size)) {
    throw new Error("Số xúc xắc không đúng luật");
  }

  const steps = dice.reduce((a, b) => a + b, 0);
  const rolled = { ...state, lastRoll: dice };
  const needed = size - player.position;

  // Vượt đích: không đi, không hỏi, giữ nguyên chuỗi đôi.
  if (steps > needed) {
    return withLog(
      { ...rolled, phase: { kind: "overshoot", dice, needed } },
      `${player.name} tung ${steps} nhưng cần đúng ${needed} để về đích`,
    );
  }

  const streak = isDouble(dice) ? player.doubleStreak + 1 : 0;
  const { question, used } = pickQuestion(
    bank,
    {
      topics: state.settings.topics,
      levels: state.settings.levels,
      used: state.usedQuestionIds,
      band: levelBand(streak),
    },
    rng,
  );
  return {
    ...rolled,
    players: updatePlayer(state.players, state.current, {
      doubleStreak: streak,
      bestStreak: Math.max(player.bestStreak, streak),
    }),
    usedQuestionIds: used,
    phase: { kind: "question", dice, steps, questionId: question.id, startedAt: now },
  };
}

export function submitAnswer(state: GameState, result: AnswerResult): GameState {
  const phase = state.phase;
  if (phase.kind !== "question") return state;
  const player = currentPlayer(state);
  return {
    ...state,
    players: updatePlayer(state.players, state.current, {
      correct: player.correct + (result.correct ? 1 : 0),
      wrong: player.wrong + (result.correct ? 0 : 1),
      // Trả lời sai thì mất chuỗi đôi.
      doubleStreak: result.correct ? player.doubleStreak : 0,
    }),
    phase: {
      kind: "result",
      dice: phase.dice,
      steps: phase.steps,
      questionId: phase.questionId,
      ...result,
    },
  };
}

function nextTurn(state: GameState): GameState {
  let players = state.players;
  let index = state.current;
  const messages: string[] = [];
  // Hai vòng là đủ: vòng đầu đã gỡ hết trạng thái mất lượt.
  for (let i = 0; i < players.length * 2; i++) {
    index = (index + 1) % players.length;
    if (!players[index].skipNext) break;
    players = updatePlayer(players, index, { skipNext: false });
    messages.push(`${players[index].name} bị mất lượt ⛔`);
  }
  return withLog({ ...state, players, current: index, phase: { kind: "awaitRoll" } }, ...messages);
}

/** Kết thúc lượt: áp dụng di chuyển, ô đặc biệt, kiểm tra thắng rồi chuyển lượt. */
export function continueTurn(state: GameState, now: number): GameState {
  const phase = state.phase;
  if (phase.kind === "overshoot") return nextTurn({ ...state, lastEffect: null });
  if (phase.kind !== "result") return state;

  const size = state.settings.boardSize;
  const player = currentPlayer(state);
  const messages: string[] = [];
  let position = player.position;

  if (phase.correct) {
    position += phase.steps;
    messages.push(`${player.name} trả lời đúng, đi ${phase.steps} ô`);
  } else if (state.settings.wrongMode === "back") {
    position = Math.max(0, position - phase.steps);
    messages.push(`${player.name} trả lời sai, lùi về ô ${position}`);
  } else {
    messages.push(`${player.name} trả lời sai, đứng yên`);
  }

  let skipNext = player.skipNext;
  let extraTurn = false;
  let lastEffect: GameState["lastEffect"] = null;
  const special = position !== player.position ? state.specialCells[position] : undefined;
  if (special && position !== size) {
    const info = SPECIAL_INFO[special];
    lastEffect = { cell: special, at: position, applied: true };
    switch (special) {
      case "forward":
        if (position + SPECIAL_STEPS <= size) {
          position += SPECIAL_STEPS;
          messages.push(`${info.icon} ${info.label}`);
        } else {
          lastEffect.applied = false;
          messages.push(`${info.icon} Vượt đích nên không tiến thêm`);
        }
        break;
      case "back":
        position = Math.max(0, position - SPECIAL_STEPS);
        messages.push(`${info.icon} ${info.label}`);
        break;
      case "skip":
        skipNext = true;
        messages.push(`${info.icon} ${player.name} sẽ mất lượt kế tiếp`);
        break;
      case "extra":
        extraTurn = true;
        messages.push(`${info.icon} ${player.name} được thêm 1 lượt`);
        break;
    }
  }

  const moved = withLog(
    {
      ...state,
      players: updatePlayer(state.players, state.current, { position, skipNext }),
      lastEffect,
    },
    ...messages,
  );

  if (position === size) {
    return withLog(
      { ...moved, phase: { kind: "finished", winnerId: player.id }, finishedAt: now },
      `🏆 ${player.name} về đích!`,
    );
  }
  if (extraTurn) return { ...moved, phase: { kind: "awaitRoll" } };
  return nextTurn(moved);
}

/** Người chơi bỏ lượt trước khi tung: không tính đúng/sai, giữ nguyên chuỗi đôi. */
export function passTurn(state: GameState): GameState {
  if (state.phase.kind !== "awaitRoll") return state;
  return nextTurn(withLog({ ...state, lastEffect: null }, `${currentPlayer(state).name} bỏ lượt`));
}

/** Bắt đầu tính giờ lại từ lúc câu hỏi thực sự hiện ra (sau popup chuỗi đôi). */
export function restartQuestionTimer(state: GameState, now: number): GameState {
  if (state.phase.kind !== "question") return state;
  return { ...state, phase: { ...state.phase, startedAt: now } };
}

export function setSound(state: GameState, soundOn: boolean): GameState {
  return { ...state, settings: { ...state.settings, soundOn } };
}

export function questionById(bank: Question[], id: string): Question | undefined {
  return bank.find((q) => q.id === id);
}
