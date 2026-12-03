"use client";

import {
  ArrowRightOutlined,
  CheckOutlined,
  CloseOutlined,
  FlagOutlined,
  SendOutlined,
  SoundOutlined,
  UndoOutlined,
} from "@ant-design/icons";
import { Alert, Button, Descriptions, Flex, Input, Progress, Result, Tag, Typography } from "antd";
import { useEffect, useRef, useState } from "react";
import { topicLabel } from "@/data/topics";
import { ANSWER_TIME_LIMIT } from "@/lib/game/constants";
import { gradeAnswer, isAutoGraded } from "@/lib/game/grading";
import { shuffle } from "@/lib/game/random";
import type { AnswerResult, Player, Question, QuestionType, WrongAnswerMode } from "@/lib/game/types";
import { playSound } from "@/lib/sound";
import { speak, speechSupported, stopSpeaking } from "@/lib/speech";
import { Modal } from "../ui";

/** Số giây cuối bắt đầu kêu tíc tắc. */
const TICK_FROM = 10;

const TYPE_INFO: Record<QuestionType, { icon: string; label: string }> = {
  translate_en_vi: { icon: "🇬🇧→🇻🇳", label: "Dịch sang tiếng Việt" },
  translate_vi_en: { icon: "🇻🇳→🇬🇧", label: "Dịch sang tiếng Anh" },
  multiple_choice: { icon: "🔘", label: "Chọn đáp án đúng" },
  fill_blank: { icon: "✏️", label: "Điền vào chỗ trống" },
  reorder: { icon: "🧩", label: "Sắp xếp thành câu" },
  listening: { icon: "🎧", label: "Nghe" },
  picture: { icon: "🖼️", label: "Nhìn hình đoán từ" },
  rewrite: { icon: "✍️", label: "Viết lại câu" },
};

function Header({ question, player, steps }: { question: Question; player: Player; steps: number }) {
  const info = TYPE_INFO[question.type];
  return (
    <Flex wrap align="center" gap={6} className="mb-4">
      <span className="mr-1 flex items-center gap-1.5 font-bold">
        <span className="size-3 rounded-full" style={{ background: player.color }} />
        {player.name}
      </span>
      <Tag color="orange" bordered={false}>
        {steps} bước
      </Tag>
      <Tag color="blue" bordered={false}>
        {question.level}
      </Tag>
      <Tag bordered={false}>{topicLabel(question.topic)}</Tag>
      <Typography.Text type="secondary" className="ml-auto text-sm">
        {info.icon} {info.label}
      </Typography.Text>
    </Flex>
  );
}

function useCountdown(startedAt: number | null): number | null {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (startedAt === null) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [startedAt]);
  if (startedAt === null) return null;
  return Math.max(0, Math.ceil(ANSWER_TIME_LIMIT - (now - startedAt) / 1000));
}

function Prompt({ question }: { question: Question }) {
  if (question.type === "fill_blank") {
    const parts = question.prompt.split("___");
    return (
      <p className="text-xl font-semibold">
        {parts.map((part, i) => (
          <span key={i}>
            {i > 0 && (
              <span className="mx-1 inline-block min-w-16 border-b-2 border-orange-400 text-center text-sm text-orange-500">
                {parts.length > 2 ? i : ""}
              </span>
            )}
            {part}
          </span>
        ))}
      </p>
    );
  }
  return <p className="text-xl font-semibold">{question.prompt}</p>;
}

export function QuestionView({
  question,
  player,
  steps,
  startedAt,
  timerEnabled,
  soundOn,
  onSubmit,
}: {
  question: Question;
  player: Player;
  steps: number;
  startedAt: number;
  timerEnabled: boolean;
  soundOn: boolean;
  onSubmit: (result: AnswerResult) => void;
}) {
  const auto = isAutoGraded(question);
  const blankCount = question.type === "fill_blank" ? question.prompt.split("___").length - 1 : 0;
  const [text, setText] = useState("");
  const [order, setOrder] = useState<number[]>([]);
  const [revealed, setRevealed] = useState(false);
  // Xáo thứ tự đáp án / từ mỗi lần câu hỏi hiện ra để người chơi không nhớ vị trí.
  const [options] = useState(() => (question.options ? shuffle(question.options, Math.random) : undefined));
  const [words] = useState(() => (question.words ? shuffle(question.words, Math.random) : []));
  const answer = question.type === "reorder" ? order.map((i) => words[i]).join(" ") : text;

  const timeLeft = useCountdown(timerEnabled && !revealed ? startedAt : null);
  const latest = useRef({ answer, onSubmit, soundOn });
  useEffect(() => {
    latest.current = { answer, onSubmit, soundOn };
  });
  useEffect(() => {
    if (timeLeft === 0) latest.current.onSubmit({ correct: false, answer: latest.current.answer, timedOut: true });
    // Tíc tắc mỗi giây trong 10 giây cuối.
    else if (timeLeft !== null && timeLeft <= TICK_FROM) playSound(timeLeft % 2 ? "tick" : "tock", latest.current.soundOn);
  }, [timeLeft]);

  useEffect(() => {
    if (question.type === "listening" && question.audioText) speak(question.audioText);
    return stopSpeaking;
  }, [question]);

  function submit() {
    if (!answer.trim()) return;
    if (auto) onSubmit({ correct: gradeAnswer(question, answer), answer, timedOut: false });
    else setRevealed(true);
  }

  const judge = (correct: boolean) => onSubmit({ correct, answer, timedOut: false });
  const pass = () => onSubmit({ correct: false, answer, timedOut: false, passed: true });

  return (
    // Lúc chờ mọi người xác nhận thì Enter không làm gì, tránh bấm nhầm Đúng/Sai.
    <Modal onEnter={revealed ? undefined : submit}>
      <Header question={question} player={player} steps={steps} />

      {timeLeft !== null && (
        <Progress
          percent={(timeLeft / ANSWER_TIME_LIMIT) * 100}
          showInfo={false}
          strokeColor={timeLeft <= 10 ? "#ef4444" : "#22c55e"}
          size="small"
          className="!mb-4"
        />
      )}

      <Flex vertical gap={16}>
        {question.type === "picture" && <p className="text-center text-8xl">{question.image}</p>}
        {question.type === "listening" && (
          <Button
            className="self-center"
            icon={<SoundOutlined />}
            onClick={() => speak(question.audioText!)}
            disabled={!speechSupported()}
          >
            {speechSupported() ? "Nghe lại" : "Trình duyệt không hỗ trợ đọc"}
          </Button>
        )}
        <Prompt question={question} />

        {options ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {options.map((option) => (
              <Button
                key={option}
                size="large"
                disabled={revealed}
                type={text === option ? "primary" : "default"}
                ghost={text === option}
                onClick={() => setText(option)}
                className="!h-auto !justify-start !whitespace-normal !py-3 !text-left"
              >
                {option}
              </Button>
            ))}
          </div>
        ) : question.type === "reorder" ? (
          <Flex vertical gap={12}>
            <Flex wrap gap={8} className="min-h-14 rounded-xl border-2 border-dashed border-orange-300 p-2">
              {order.map((wordIndex, i) => (
                <Button key={wordIndex} type="primary" onClick={() => setOrder(order.filter((_, j) => j !== i))}>
                  {words[wordIndex]}
                </Button>
              ))}
            </Flex>
            <Flex wrap gap={8}>
              {words.map((word, i) => (
                <Button
                  key={i}
                  disabled={order.includes(i)}
                  onClick={() => setOrder([...order, i])}
                  className={order.includes(i) ? "invisible" : ""}
                >
                  {word}
                </Button>
              ))}
            </Flex>
          </Flex>
        ) : (
          <Input
            autoFocus
            size="large"
            value={text}
            disabled={revealed}
            onChange={(e) => setText(e.target.value)}
            placeholder={
              blankCount > 1 ? `Nhập ${blankCount} đáp án theo thứ tự, cách nhau bởi dấu /` : "Nhập câu trả lời…"
            }
          />
        )}

        {revealed ? (
          <Alert
            type="info"
            message="Đáp án tham khảo"
            description={
              <Flex vertical gap={12}>
                <ul className="list-disc pl-5 font-semibold">
                  {question.answers.map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
                <span className="font-semibold">
                  Mọi người xác nhận: <b className="font-extrabold">{player.name}</b> trả lời đúng chưa?
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    size="large"
                    color="green"
                    variant="solid"
                    icon={<CheckOutlined />}
                    onClick={() => judge(true)}
                  >
                    Đúng
                  </Button>
                  <Button size="large" type="primary" danger icon={<CloseOutlined />} onClick={() => judge(false)}>
                    Sai
                  </Button>
                </div>
              </Flex>
            }
          />
        ) : (
          <Flex wrap align="center" gap={8}>
            <Button icon={<FlagOutlined />} onClick={pass} title="Tính như trả lời sai">
              Bỏ lượt
            </Button>
            {question.type === "reorder" && (
              <Button icon={<UndoOutlined />} onClick={() => setOrder([])} disabled={!order.length}>
                Làm lại
              </Button>
            )}
            <span className="ml-auto text-lg font-bold tabular-nums text-gray-500">
              {timeLeft !== null && `⏱ ${timeLeft}s`}
            </span>
            <Button type="primary" size="large" icon={<SendOutlined />} onClick={submit} disabled={!answer.trim()}>
              {auto ? "Nộp bài" : "Xem đáp án"}
            </Button>
          </Flex>
        )}
      </Flex>
    </Modal>
  );
}

export function ResultView({
  question,
  player,
  steps,
  correct,
  answer,
  timedOut,
  passed,
  wrongMode,
  onContinue,
}: {
  question: Question;
  player: Player;
  steps: number;
  correct: boolean;
  answer: string;
  timedOut: boolean;
  passed?: boolean;
  wrongMode: WrongAnswerMode;
  onContinue: () => void;
}) {
  const outcome = correct ? `Đi ${steps} bước` : wrongMode === "back" ? `Lùi ${steps} bước` : "Đứng yên";
  const [icon, title] = correct
    ? ["🎉", "Chính xác!"]
    : passed
      ? ["🏳️", "Bỏ lượt"]
      : timedOut
        ? ["⏰", "Hết giờ!"]
        : ["😢", "Chưa đúng"];
  return (
    <Modal onEnter={onContinue} onEscape={onContinue}>
      <Header question={question} player={player} steps={steps} />
      <Result
        icon={<span className="text-6xl">{icon}</span>}
        status={correct ? "success" : "error"}
        title={<span className={correct ? "text-green-600" : "text-red-600"}>{title}</span>}
        subTitle={<span className="font-semibold">{outcome}</span>}
      />
      <Descriptions
        column={1}
        size="small"
        bordered
        className="mt-4"
        items={[
          { key: "q", label: "Đề bài", children: question.audioText ?? question.prompt },
          ...(answer ? [{ key: "a", label: "Câu trả lời", children: answer }] : []),
          { key: "k", label: "Đáp án", children: <b>{question.answers.join(" / ")}</b> },
        ]}
      />
      {question.explanation && <Alert type="info" showIcon className="!mt-3" message={question.explanation} />}
      <Button
        type="primary"
        size="large"
        block
        autoFocus
        className="!mt-5"
        icon={<ArrowRightOutlined />}
        iconPosition="end"
        onClick={onContinue}
      >
        Tiếp tục
      </Button>
    </Modal>
  );
}
