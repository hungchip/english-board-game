"use client";

import {
  ArrowRightOutlined,
  FlagOutlined,
  HomeOutlined,
  MutedOutlined,
  PlusOutlined,
  SoundOutlined,
} from "@ant-design/icons";
import { Button, Card, Empty, Flex, notification, Timeline, Typography } from "antd";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { QUESTIONS } from "@/data/questions";
import { diceCountFor } from "@/lib/game/board";
import { SPECIAL_INFO } from "@/lib/game/constants";
import {
  continueTurn,
  currentPlayer,
  passTurn,
  questionById,
  restartQuestionTimer,
  roll,
  setSound,
  startGame,
  submitAnswer,
} from "@/lib/game/engine";
import { rollDice } from "@/lib/game/random";
import type { AnswerResult, GameState, Player } from "@/lib/game/types";
import { playSound } from "@/lib/sound";
import { setCurrentGame, useCurrentGame } from "@/lib/gameStore";
import { useHotkeys } from "@/lib/useHotkeys";
import { LinkButton, Modal } from "../ui";
import { Board } from "./Board";
import { DicePair } from "./Dice";
import { GameClock } from "./GameClock";
import { QuestionView, ResultView } from "./ExerciseModal";
import { NoticeModal, type Notice } from "./NoticeModal";
import { WithBoldNames } from "../PlayerName";
import { PlayerPanel } from "./PlayerPanel";
import { WinScreen } from "./WinScreen";

/** Chỉ gọi trong hàm xử lý sự kiện (lint react-hooks/purity bắt nhầm Date.now trong handler). */
const now = () => Date.now();

const STEP_MS = 230;
const ROLL_FRAMES = 8;
const ROLL_FRAME_MS = 80;

export default function PlayScreen() {
  const game = useCurrentGame();

  if (!game) {
    return (
      <Empty
        className="p-10"
        description={
          <>
            <Typography.Text strong>Chưa có ván nào đang chơi.</Typography.Text>
            <br />
            <Typography.Text type="secondary">Ván chơi không được lưu lại, tải lại trang sẽ mất ván.</Typography.Text>
          </>
        }
      >
        <LinkButton type="primary" href="/new" icon={<PlusOutlined />}>
          Tạo ván mới
        </LinkButton>
      </Empty>
    );
  }
  // Ván mới (chơi lại, tạo ván khác) thì khởi tạo lại vị trí hiển thị, xúc xắc…
  return <Game key={game.id} game={game} />;
}

/** Điểm dừng tạm của một quân (ô ⏩/⏪) trước khi đi tiếp tới vị trí thật. */
interface Waypoint {
  playerId: string;
  at: number;
}

/**
 * Quân cờ đi từng ô một tới vị trí thật. Có waypoint thì đi tới ô đó trước và dừng lại
 * (moving = false) để hiện popup ô đặc biệt; bỏ waypoint thì đi tiếp tới vị trí thật.
 */
function useAnimatedPositions(players: Player[], soundOn: boolean, waypoint: Waypoint | null) {
  const [shown, setShown] = useState<Record<string, number>>(() =>
    Object.fromEntries(players.map((p) => [p.id, p.position])),
  );
  const target = (p: Player) => (waypoint?.playerId === p.id ? waypoint.at : p.position);
  const pending = players.find((p) => shown[p.id] !== target(p));
  const pendingId = pending?.id;
  const pendingTarget = pending ? target(pending) : 0;
  useEffect(() => {
    if (!pendingId) return;
    const timer = setTimeout(() => {
      setShown((s) => ({ ...s, [pendingId]: s[pendingId] + Math.sign(pendingTarget - s[pendingId]) }));
      playSound("step", soundOn);
    }, STEP_MS);
    return () => clearTimeout(timer);
  }, [pendingId, pendingTarget, shown, soundOn]);
  return { shown, moving: Boolean(pending) };
}

/** Lượt sắp tới; seq tăng mỗi lần đổi lượt để thông báo chỉ hiện một lần. */
interface TurnInfo {
  seq: number;
  playerId: string;
  /** Những người vừa bị bỏ qua do ô ⛔. */
  skipped: string[];
  extra: boolean;
}

/** Thông tin "Đến lượt…" sau khi chuyển từ before sang after. */
function turnInfo(before: GameState, after: GameState): Omit<TurnInfo, "seq"> {
  const skipped = before.players
    .filter((p) => p.skipNext && !after.players.find((q) => q.id === p.id)!.skipNext)
    .map((p) => p.name);
  return { playerId: currentPlayer(after).id, skipped, extra: after.current === before.current };
}

const TURN_NOTIFY_SECONDS = 5;

function Game({ game }: { game: GameState }) {
  const setGame = setCurrentGame;
  // Popup chỉ là trạng thái giao diện, hiện lần lượt sau khi quân đi xong.
  const [notices, setNotices] = useState<Notice[]>([]);
  const [turn, setTurn] = useState<TurnInfo | null>(() =>
    game.phase.kind === "awaitRoll"
      ? { seq: 1, playerId: currentPlayer(game).id, skipped: [], extra: false }
      : null,
  );
  const nextTurn = (before: GameState, after: GameState) =>
    setTurn((t) => ({ ...turnInfo(before, after), seq: (t?.seq ?? 0) + 1 }));
  const [notify, notifyHolder] = notification.useNotification();
  const shownTurn = useRef(0);
  // Chuông chỉ kêu một lần mỗi lượt (không kêu lại khi quay lại trang hay StrictMode gắn lại).
  const chimedTurn = useRef(0);
  const [rolling, setRolling] = useState<number[] | null>(null);
  const rollTimer = useRef<ReturnType<typeof setInterval>>(undefined);
  // Quân dừng ở ô ⏩/⏪ trước, đóng popup ô đặc biệt rồi mới đi tiếp 2 ô.
  const [waypoint, setWaypoint] = useState<Waypoint | null>(null);
  const { shown, moving } = useAnimatedPositions(game.players, game.settings.soundOn, waypoint);

  // Rời trang giữa lúc đang tung thì huỷ lượt tung, khi quay lại bấm tung lại được.
  // Thông báo nằm ngoài trang (góc màn hình) nên cũng đóng luôn khi rời trang.
  useLayoutEffect(
    () => () => {
      clearInterval(rollTimer.current);
      setRolling(null);
      notify.destroy();
      // Hiện lại thông báo lượt hiện tại khi quay lại trang (và khi StrictMode gắn lại component).
      shownTurn.current = 0;
    },
    [notify],
  );

  const { phase, settings } = game;
  const size = settings.boardSize;
  const player = currentPlayer(game);
  const diceCount = diceCountFor(player.position, size);
  const sound = (name: Parameters<typeof playSound>[0]) => playSound(name, settings.soundOn);

  function handleRoll() {
    if (rolling || moving || phase.kind !== "awaitRoll") return;
    sound("dice");
    let frame = 0;
    setRolling(rollDice(diceCount, Math.random));
    rollTimer.current = setInterval(() => {
      frame++;
      if (frame < ROLL_FRAMES) {
        setRolling(rollDice(diceCount, Math.random));
        return;
      }
      clearInterval(rollTimer.current);
      setRolling(null);
      const next = roll(game, rollDice(diceCount, Math.random), QUESTIONS, Math.random, Date.now());
      const streak = next.players[next.current].doubleStreak;
      if (next.phase.kind === "question" && streak > 0) {
        setNotices([{ kind: "streak", playerId: player.id, streak }]);
      }
      setGame(next);
    }, ROLL_FRAME_MS);
  }

  function closeNotice() {
    const [closing, ...rest] = notices;
    // Câu hỏi bắt đầu tính giờ khi popup chuỗi đôi đóng lại.
    if (closing?.kind === "streak") setGame(restartQuestionTimer(game, Date.now()));
    if (closing?.kind === "effect") setWaypoint(null);
    setNotices(rest);
  }

  function handleSubmit(result: AnswerResult) {
    sound(result.correct ? "correct" : "wrong");
    setGame(submitAnswer(game, result));
  }

  function handleContinue() {
    const next = continueTurn(game, now());
    const queue: Notice[] = [];
    if (next.lastEffect) {
      const { cell, at, applied } = next.lastEffect;
      queue.push({ kind: "effect", playerId: player.id, cell, applied });
      if (applied && (cell === "forward" || cell === "back")) setWaypoint({ playerId: player.id, at });
    }
    if (next.phase.kind === "finished") sound("win");
    else nextTurn(game, next);
    setNotices(queue);
    setGame(next);
  }

  function handlePass() {
    if (rolling || phase.kind !== "awaitRoll") return;
    const next = passTurn(game);
    nextTurn(game, next);
    setGame(next);
  }

  function handleReplay() {
    const drafts = game.players.map(({ name, color }) => ({ name, color }));
    setGame(startGame(drafts, settings, Math.random, Date.now()));
  }

  const question = phase.kind === "question" || phase.kind === "result" ? questionById(QUESTIONS, phase.questionId) : undefined;
  const winner = phase.kind === "finished" ? game.players.find((p) => p.id === phase.winnerId) : undefined;
  const dice = rolling ?? game.lastRoll ?? Array(diceCount).fill(1);
  const names = game.players.map((p) => p.name);
  const notice = !moving ? notices[0] : undefined;
  const calm = !moving && notices.length === 0;
  const canAct = calm && !rolling && phase.kind === "awaitRoll";

  const soundOn = settings.soundOn;
  // Tiếng "ô đặc biệt" phát đúng lúc popup ô đặc biệt / chuỗi đôi hiện ra (quân đã tới ô).
  const soundedNotice = useRef<Notice | null>(null);
  useEffect(() => {
    if (!notice || soundedNotice.current === notice) return;
    soundedNotice.current = notice;
    playSound("special", soundOn);
  }, [notice, soundOn]);

  // Báo "Đến lượt…" ở góc trên bên phải (kèm chuông) khi quân đã đi xong và không còn popup nào.
  useEffect(() => {
    if (!calm || !turn || shownTurn.current === turn.seq) return;
    shownTurn.current = turn.seq;
    const p = game.players.find((x) => x.id === turn.playerId);
    if (!p) return;
    if (chimedTurn.current !== turn.seq) {
      chimedTurn.current = turn.seq;
      playSound("turn", soundOn);
    }
    notify.open({
      key: "turn",
      placement: "topRight",
      duration: TURN_NOTIFY_SECONDS,
      icon: <span className="mt-1 block size-5 rounded-full" style={{ background: p.color }} />,
      message: (
        <span className="text-base">
          {turn.extra ? "Lượt thêm của " : "Đến lượt "}
          <b style={{ color: p.color }}>{p.name}</b>
        </span>
      ),
      description: (
        <>
          {turn.skipped.length > 0 && (
            <div className="mb-1 text-red-600">
              ⛔ <b>{turn.skipped.join(", ")}</b> bị mất lượt
            </div>
          )}
          Bấm “Tung xúc xắc” hoặc nhấn Enter.
        </>
      ),
    });
  }, [calm, turn, notify, game.players, soundOn]);
  // Không có popup nào thì Enter = tung xúc xắc.
  useHotkeys({ onEnter: canAct ? handleRoll : undefined, idleOnly: true });

  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
      {notifyHolder}
      <div className="min-w-0 flex-1">
        <Board
          size={size}
          specialCells={game.specialCells}
          players={game.players}
          shown={shown}
          currentId={player.id}
        />
        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
          {Object.values(SPECIAL_INFO).map((info) => (
            <span key={info.icon}>
              {info.icon} {info.label}
            </span>
          ))}
        </p>
      </div>

      <aside className="flex w-full flex-col gap-4 lg:w-80">
        <Card size="small">
          <Flex justify="space-between" align="center">
            <Typography.Text type="secondary" strong>
              ⏱ Thời gian ván
            </Typography.Text>
            <span className="text-xl font-extrabold tabular-nums">
              <GameClock startedAt={game.startedAt} finishedAt={game.finishedAt} />
            </span>
          </Flex>
        </Card>

        <Card className="text-center">
          <Typography.Text type="secondary">Đến lượt</Typography.Text>
          <p className="mb-3 flex items-center justify-center gap-2 text-2xl font-extrabold">
            <span className="size-5 rounded-full" style={{ background: player.color }} />
            {player.name}
          </p>
          <DicePair values={dice} rolling={!!rolling} />
          <Button type="primary" size="large" block className="mt-4" onClick={handleRoll} disabled={!canAct}>
            🎲 Tung {diceCount === 1 ? "1 xúc xắc" : "xúc xắc"}
          </Button>
          <Button block className="mt-2" icon={<FlagOutlined />} onClick={handlePass} disabled={!canAct}>
            Bỏ lượt
          </Button>
          {diceCount === 1 && phase.kind !== "finished" && (
            <Typography.Text type="secondary" className="mt-2 block text-xs">
              Còn {size - player.position} ô nên chỉ tung 1 xúc xắc
            </Typography.Text>
          )}
        </Card>

        <Card size="small" title="Người chơi">
          <PlayerPanel players={game.players} currentId={player.id} size={size} />
        </Card>

        <Card size="small" title="Diễn biến">
          {/* Giới hạn chiều cao, nhiều diễn biến thì cuộn trong khung. */}
          <div className="-mr-2 max-h-64 overflow-y-auto pr-2 pt-2">
            <Timeline
              className="-mb-6"
              items={game.log.map((line, i) => ({
                key: `${game.log.length - i}-${line}`,
                color: i === 0 ? "orange" : "gray",
                children: (
                  <span className={i === 0 ? "font-semibold" : "text-gray-500"}>
                    <WithBoldNames text={line} names={names} />
                  </span>
                ),
              }))}
            />
          </div>
        </Card>

        <Flex gap={8}>
          <Button
            className="flex-1"
            icon={settings.soundOn ? <SoundOutlined /> : <MutedOutlined />}
            onClick={() => setGame(setSound(game, !settings.soundOn))}
          >
            {settings.soundOn ? "Tắt tiếng" : "Bật tiếng"}
          </Button>
          <LinkButton href="/" className="flex-1" icon={<HomeOutlined />}>
            Trang chủ
          </LinkButton>
        </Flex>
      </aside>

      {notice && (
        <NoticeModal
          key={notices.length}
          notice={notice}
          players={game.players}
          onClose={closeNotice}
        />
      )}
      {calm && phase.kind === "overshoot" && (
        <Modal onEnter={handleContinue} onEscape={handleContinue}>
          <Flex vertical align="center" gap={12} className="text-center">
            <DicePair values={phase.dice} />
            <Typography.Title level={4} className="!mb-0">
              Tung được {phase.dice.reduce((a, b) => a + b, 0)} nhưng cần đúng {phase.needed} bước để về đích!
            </Typography.Title>
            <Typography.Text type="secondary">
              <b className="text-gray-900">{player.name}</b> đứng yên và mất lượt này.
            </Typography.Text>
            <Button
              type="primary"
              size="large"
              block
              autoFocus
              onClick={handleContinue}
              icon={<ArrowRightOutlined />}
              iconPosition="end"
            >
              Tiếp tục
            </Button>
          </Flex>
        </Modal>
      )}
      {calm && phase.kind === "question" && question && (
        <QuestionView
          key={`${phase.questionId}-${phase.startedAt}`}
          question={question}
          player={player}
          steps={phase.steps}
          startedAt={phase.startedAt}
          timerEnabled={settings.timerEnabled}
          soundOn={settings.soundOn}
          onSubmit={handleSubmit}
        />
      )}
      {phase.kind === "result" && question && (
        <ResultView
          question={question}
          player={player}
          steps={phase.steps}
          correct={phase.correct}
          answer={phase.answer}
          timedOut={phase.timedOut}
          passed={phase.passed}
          wrongMode={settings.wrongMode}
          onContinue={handleContinue}
        />
      )}
      {calm && winner && (
        <WinScreen
          winner={winner}
          players={game.players}
          size={size}
          duration={(game.finishedAt ?? game.startedAt) - game.startedAt}
          onReplay={handleReplay}
        />
      )}
    </div>
  );
}
