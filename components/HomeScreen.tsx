"use client";

import { PlayCircleOutlined, PlusOutlined } from "@ant-design/icons";
import { Alert, Card, Flex, Typography } from "antd";
import { useCurrentGame } from "@/lib/gameStore";
import { LinkButton } from "./ui";

const RULES = [
  "Mỗi lượt tung 2 xúc xắc (còn từ 6 ô trở xuống thì tung 1).",
  "Làm đúng bài tập thì đi số bước bằng tổng xúc xắc, sai thì đứng yên.",
  "Tung ra đôi thì câu hỏi khó hơn. Đôi nhiều lượt liên tiếp thì càng khó.",
  "Phải tung đúng số bước để về đích. Ai về đích trước thì thắng.",
  "Ô đặc biệt: ⏩ tiến 2 · ⏪ lùi 2 · ⛔ mất lượt · 🔁 thêm lượt.",
];

export default function HomeScreen() {
  const game = useCurrentGame();
  // Ván chỉ nằm trong bộ nhớ: còn khi đi qua lại giữa các trang, mất khi tải lại trang.
  const inProgress = game && game.phase.kind !== "finished" ? game : null;

  return (
    <Flex vertical gap={24}>
      {inProgress && (
        <Alert
          type="warning"
          showIcon
          message={<b>Đang có một ván chơi dở</b>}
          description={
            <>
              <b>{inProgress.players.map((p) => p.name).join(", ")}</b> · Bàn cờ {inProgress.settings.boardSize} ô
            </>
          }
          action={
            <LinkButton type="primary" href="/play" icon={<PlayCircleOutlined />}>
              Quay lại ván đang chơi
            </LinkButton>
          }
        />
      )}
      <Flex justify="center">
        <LinkButton type={inProgress ? "default" : "primary"} size="large" href="/new" icon={<PlusOutlined />}>
          Tạo ván mới
        </LinkButton>
      </Flex>
      <Card title="Luật chơi">
        <ul className="list-disc space-y-1.5 pl-5">
          {RULES.map((rule) => (
            <li key={rule}>
              <Typography.Text>{rule}</Typography.Text>
            </li>
          ))}
        </ul>
      </Card>
    </Flex>
  );
}
