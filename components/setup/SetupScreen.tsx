"use client";

import { QUESTIONS } from "@/data/questions";
import { TOPICS } from "@/data/topics";
import {
  ANSWER_TIME_LIMIT,
  DEFAULT_BOARD_SIZE,
  DEFAULT_PLAYERS,
  LEVELS,
  MAX_BOARD_SIZE,
  MAX_NAME_LENGTH,
  MAX_PLAYERS,
  MIN_BOARD_SIZE,
  MIN_PLAYERS,
  PLAYER_COLORS,
} from "@/lib/game/constants";
import { startGame } from "@/lib/game/engine";
import { filterQuestions } from "@/lib/game/questions";
import {
  firstFreeColor,
  isValidSetup,
  validatePlayers,
} from "@/lib/game/setup";
import type { GameSettings, Level, PlayerDraft } from "@/lib/game/types";
import { setCurrentGame } from "@/lib/gameStore";
import { loadSetup, saveSetup } from "@/lib/storage";
import {
  DeleteOutlined,
  HomeOutlined,
  PlayCircleOutlined,
  PlusOutlined,
} from "@ant-design/icons";
import {
  Alert,
  Avatar,
  Button,
  Card,
  Flex,
  Input,
  Radio,
  Slider,
  Switch,
  Tag,
  Tooltip,
  Typography,
} from "antd";
import { useRouter } from "next/navigation";
import { use, useState } from "react";
import { browser } from "react-dom";
import { LinkButton } from "../ui";

interface Row extends PlayerDraft {
  key: number;
}

const DEFAULT_SETTINGS: GameSettings = {
  boardSize: DEFAULT_BOARD_SIZE,
  wrongMode: "stay",
  timerEnabled: true,
  topics: [],
  levels: [],
  soundOn: true,
};

/** Chip chủ đề có viền như nút (viết inline để chạy giống nhau ở dev và build). */
const topicTagStyle = (checked: boolean) => ({
  marginInlineEnd: 0,
  padding: "2px 10px",
  border: `1px solid ${checked ? "transparent" : "#d1d5db"}`,
  borderRadius: 999,
  fontSize: 13,
  fontWeight: 600,
});

const questionCount = (topic: string) =>
  QUESTIONS.filter((q) => q.topic === topic).length;

export default function SetupScreen() {
  use(browser("Thiết lập lần trước được lưu trong localStorage."));
  const router = useRouter();
  const [initial] = useState(() => loadSetup());
  const [rows, setRows] = useState<Row[]>(() =>
    (
      initial?.players ??
      PLAYER_COLORS.slice(0, DEFAULT_PLAYERS).map((color) => ({
        name: "",
        color,
      }))
    ).map((p, key) => ({ ...p, key })),
  );
  const [nextKey, setNextKey] = useState(MAX_PLAYERS);
  // Chỉ lấy các khoá đang dùng; bỏ chủ đề / trình độ không còn tồn tại.
  const [settings, setSettings] = useState<GameSettings>(() => {
    const saved: Partial<GameSettings> = initial?.settings ?? {};
    const { boardSize, wrongMode, timerEnabled, topics, levels, soundOn } = {
      ...DEFAULT_SETTINGS,
      ...saved,
    };
    return {
      boardSize,
      wrongMode,
      timerEnabled,
      topics: (topics ?? []).filter((id) => TOPICS.some((t) => t.id === id)),
      levels: (levels ?? []).filter((l) => LEVELS.includes(l)),
      soundOn,
    };
  });
  const [submitted, setSubmitted] = useState(false);

  const errors = validatePlayers(rows);
  const patchSettings = (patch: Partial<GameSettings>) =>
    setSettings((s) => ({ ...s, ...patch }));
  const patchRow = (key: number, patch: Partial<PlayerDraft>) =>
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  function addRow() {
    setRows((rs) => [
      ...rs,
      { key: nextKey, name: "", color: firstFreeColor(rs) },
    ]);
    setNextKey((k) => k + 1);
  }

  function toggleTopic(id: string) {
    const topics = settings.topics.includes(id)
      ? settings.topics.filter((t) => t !== id)
      : [...settings.topics, id];
    patchSettings({ topics });
  }

  function toggleLevel(level: Level) {
    const levels = settings.levels.includes(level)
      ? settings.levels.filter((l) => l !== level)
      : [...settings.levels, level];
    patchSettings({ levels });
  }

  // Số câu khớp cả chủ đề lẫn trình độ đang chọn.
  const matching = filterQuestions(
    QUESTIONS,
    settings.topics,
    settings.levels,
  ).length;

  function start() {
    setSubmitted(true);
    if (!isValidSetup(rows) || matching === 0) return;
    const players = rows.map(({ name, color }) => ({
      name: name.trim(),
      color,
    }));
    saveSetup(players, settings);
    setCurrentGame(startGame(players, settings, Math.random, Date.now()));
    router.push("/play");
  }

  return (
    // Dùng form để Enter trong ô nhập tên là bắt đầu ván.
    <form
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        start();
      }}
    >
      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <Card
          title="Người chơi"
          extra={
            <Typography.Text type="secondary">
              {rows.length}/{MAX_PLAYERS} · tối thiểu {MIN_PLAYERS}
            </Typography.Text>
          }
        >
          {/* Danh sách dài thì cuộn trong khung, nút "Thêm" và phần cấu hình vẫn nằm yên. */}
          <ol className="-mr-2 flex max-h-[50dvh] flex-col gap-3 overflow-y-auto pr-2 lg:max-h-[calc(100dvh-22rem)]">
            {rows.map((row, i) => {
              const error = submitted || row.name ? errors[i] : null;
              return (
                <li
                  key={row.key}
                  className="rounded-xl border border-gray-200 p-3"
                >
                  <Flex align="center" gap={8}>
                    <Avatar style={{ background: row.color, flexShrink: 0 }}>
                      {row.name.trim().charAt(0).toUpperCase() || i + 1}
                    </Avatar>
                    <Input
                      // Dòng vừa thêm (key ≥ MAX_PLAYERS) được focus và cuộn tới.
                      autoFocus={row.key >= MAX_PLAYERS}
                      value={row.name}
                      maxLength={MAX_NAME_LENGTH}
                      showCount
                      status={error ? "error" : undefined}
                      onChange={(e) =>
                        patchRow(row.key, { name: e.target.value })
                      }
                      placeholder={`Tên người chơi ${i + 1}`}
                      aria-label={`Tên người chơi ${i + 1}`}
                      className="font-bold"
                    />
                    <Tooltip title="Xoá người chơi">
                      <Button
                        type="text"
                        danger
                        icon={<DeleteOutlined />}
                        onClick={() =>
                          setRows((rs) => rs.filter((r) => r.key !== row.key))
                        }
                        disabled={rows.length <= MIN_PLAYERS}
                        aria-label="Xoá người chơi"
                      />
                    </Tooltip>
                  </Flex>
                  <Flex wrap gap={6} className="mt-2 pl-10">
                    {PLAYER_COLORS.map((color) => {
                      const taken = rows.some(
                        (r) => r.key !== row.key && r.color === color,
                      );
                      const selected = row.color === color;
                      return (
                        <button
                          key={color}
                          type="button"
                          disabled={taken}
                          onClick={() => patchRow(row.key, { color })}
                          aria-label={`Chọn màu ${color}`}
                          aria-pressed={selected}
                          className={`size-6 cursor-pointer rounded-full transition disabled:cursor-not-allowed disabled:opacity-20 ${
                            selected ? "ring-2 ring-gray-800 ring-offset-2" : ""
                          }`}
                          style={{ background: color }}
                        />
                      );
                    })}
                  </Flex>
                  {error && (
                    <Typography.Text
                      type="danger"
                      className="mt-1 block pl-10 text-sm"
                    >
                      {error}
                    </Typography.Text>
                  )}
                </li>
              );
            })}
          </ol>
          <Button
            type="dashed"
            block
            icon={<PlusOutlined />}
            className="mt-3"
            onClick={addRow}
            disabled={rows.length >= MAX_PLAYERS}
          >
            Thêm người chơi
          </Button>
        </Card>

        <Card title="Cấu hình ván">
          <Flex vertical gap={20}>
            <div>
              <Typography.Text strong>
                Số ô bàn cờ:{" "}
                <span className="text-orange-600">{settings.boardSize}</span>
              </Typography.Text>
              <Slider
                min={MIN_BOARD_SIZE}
                max={MAX_BOARD_SIZE}
                value={settings.boardSize}
                onChange={(boardSize) => patchSettings({ boardSize })}
                marks={{
                  [MIN_BOARD_SIZE]: MIN_BOARD_SIZE,
                  45: 45,
                  [MAX_BOARD_SIZE]: MAX_BOARD_SIZE,
                }}
              />
            </div>

            <div>
              <Typography.Text strong className="mb-2 block">
                Khi trả lời sai
              </Typography.Text>
              <Radio.Group
                value={settings.wrongMode}
                onChange={(e) => patchSettings({ wrongMode: e.target.value })}
                options={[
                  { value: "stay", label: "Đứng yên" },
                  { value: "back", label: "Lùi lại theo số xúc xắc" },
                ]}
              />
            </div>

            <Flex align="center" gap={10}>
              <Switch
                id="timer"
                checked={settings.timerEnabled}
                onChange={(timerEnabled) => patchSettings({ timerEnabled })}
              />
              <label htmlFor="timer" className="cursor-pointer font-semibold">
                Giới hạn {ANSWER_TIME_LIMIT} giây mỗi câu
              </label>
            </Flex>

            <Flex align="center" gap={10}>
              <Switch
                id="sound"
                checked={settings.soundOn}
                onChange={(soundOn) => patchSettings({ soundOn })}
              />
              <label htmlFor="sound" className="cursor-pointer font-semibold">
                Âm thanh
              </label>
            </Flex>

            <div>
              <Typography.Text strong className="mb-2 block">
                Trình độ
              </Typography.Text>
              <Flex wrap gap={8}>
                <Tag.CheckableTag
                  checked={settings.levels.length === 0}
                  onChange={() => patchSettings({ levels: [] })}
                  style={topicTagStyle(settings.levels.length === 0)}
                >
                  🎲 Tất cả
                </Tag.CheckableTag>
                {LEVELS.map((level) => (
                  <Tag.CheckableTag
                    key={level}
                    checked={settings.levels.includes(level)}
                    onChange={() => toggleLevel(level)}
                    style={topicTagStyle(settings.levels.includes(level))}
                  >
                    {level}{" "}
                    <span className="opacity-60">
                      (
                      {
                        filterQuestions(QUESTIONS, settings.topics, [level])
                          .length
                      }
                      )
                    </span>
                  </Tag.CheckableTag>
                ))}
              </Flex>
            </div>

            <div>
              <Typography.Text strong className="mb-2 block">
                Chủ đề
              </Typography.Text>
              <Flex wrap gap={8}>
                <Tag.CheckableTag
                  checked={settings.topics.length === 0}
                  onChange={() => patchSettings({ topics: [] })}
                  style={topicTagStyle(settings.topics.length === 0)}
                >
                  🎲 Ngẫu nhiên
                </Tag.CheckableTag>
                {TOPICS.map((topic) => {
                  const count = questionCount(topic.id);
                  return count === 0 ? (
                    <Tag
                      key={topic.id}
                      className="opacity-50"
                      style={topicTagStyle(false)}
                    >
                      {topic.label} (0)
                    </Tag>
                  ) : (
                    <Tag.CheckableTag
                      key={topic.id}
                      checked={settings.topics.includes(topic.id)}
                      onChange={() => toggleTopic(topic.id)}
                      style={topicTagStyle(settings.topics.includes(topic.id))}
                    >
                      {topic.label}{" "}
                      <span className="opacity-60">
                        (
                        {
                          filterQuestions(QUESTIONS, [topic.id], settings.levels)
                            .length
                        }
                        )
                      </span>
                    </Tag.CheckableTag>
                  );
                })}
              </Flex>
              <Typography.Text type="secondary" className="mt-2 block text-sm">
                Số trong ngoặc là số câu hỏi khớp với lựa chọn còn lại. Chủ đề
                chưa có câu hỏi thì chưa chọn được.
              </Typography.Text>
              {matching > 0 ? (
                <Typography.Text className="mt-2 block">
                  Ván này sẽ rút từ <b>{matching}</b> câu hỏi phù hợp.
                </Typography.Text>
              ) : (
                <Alert
                  className="!mt-2"
                  type="error"
                  showIcon
                  message="Không có câu hỏi nào khớp với chủ đề và trình độ đã chọn."
                />
              )}
            </div>
          </Flex>
        </Card>
      </div>

      {submitted && !isValidSetup(rows) && (
        <Alert
          type="error"
          showIcon
          message="Kiểm tra lại danh sách người chơi."
        />
      )}
      <Flex justify="space-between" gap={12}>
        <LinkButton href="/" size="large" icon={<HomeOutlined />}>
          Trang chủ
        </LinkButton>
        <Button
          type="primary"
          htmlType="submit"
          size="large"
          icon={<PlayCircleOutlined />}
        >
          Bắt đầu
        </Button>
      </Flex>
    </form>
  );
}
