"use client";

import { ArrowRightOutlined } from "@ant-design/icons";
import { Button, Flex, Tag, Typography } from "antd";
import { SPECIAL_INFO, SPECIAL_STEPS } from "@/lib/game/constants";
import { levelBand } from "@/lib/game/questions";
import type { Player, SpecialCell } from "@/lib/game/types";
import { Modal } from "../ui";

export type Notice =
  | { kind: "effect"; playerId: string; cell: SpecialCell; applied: boolean }
  | { kind: "streak"; playerId: string; streak: number };

function Name({ player }: { player: Player }) {
  return (
    <b className="inline-flex items-center gap-1.5">
      <span className="size-3.5 rounded-full" style={{ background: player.color }} />
      {player.name}
    </b>
  );
}

const EFFECT_TEXT: Record<SpecialCell, (name: React.ReactNode) => React.ReactNode> = {
  forward: (name) => (
    <>
      {name} được tiến thêm {SPECIAL_STEPS} ô!
    </>
  ),
  back: (name) => (
    <>
      {name} bị lùi {SPECIAL_STEPS} ô!
    </>
  ),
  skip: (name) => <>{name} sẽ mất lượt kế tiếp!</>,
  extra: (name) => <>{name} được thêm 1 lượt!</>,
};

export function NoticeModal({
  notice,
  players,
  onClose,
}: {
  notice: Notice;
  players: Player[];
  onClose: () => void;
}) {
  const player = players.find((p) => p.id === notice.playerId)!;

  if (notice.kind === "effect") {
    const info = SPECIAL_INFO[notice.cell];
    return (
      <Modal onEnter={onClose} onEscape={onClose}>
        <Flex vertical align="center" gap={12} className="text-center">
          <p className="text-7xl">{info.icon}</p>
          <Tag color="purple" bordered={false}>
            Ô ĐẶC BIỆT
          </Tag>
          <p className="text-2xl">
            {notice.applied ? (
              EFFECT_TEXT[notice.cell](<Name player={player} />)
            ) : (
              <>
                <Name player={player} /> vào ô tiến thêm nhưng vượt đích nên đứng lại.
              </>
            )}
          </p>
          <Button type="primary" size="large" block autoFocus className="!mt-2" onClick={onClose}>
            OK
          </Button>
        </Flex>
      </Modal>
    );
  }

  const band = levelBand(notice.streak);
  return (
    <Modal onEnter={onClose} onEscape={onClose}>
      <Flex vertical align="center" gap={12} className="text-center">
        <p className="text-7xl">🔥</p>
        <p className="text-3xl font-extrabold text-orange-600">
          {notice.streak === 1 ? "Ra đôi!" : `Đôi liên tiếp ×${notice.streak}!`}
        </p>
        <p className="text-lg">
          <Name player={player} /> nhận câu hỏi trình độ{" "}
          <Tag color="blue" bordered={false} className="!text-base">
            {band[0]}–{band[1]}
          </Tag>
        </p>
        <Typography.Text type="secondary">Trả lời đúng để giữ chuỗi, sai sẽ mất chuỗi.</Typography.Text>
        <Button
          type="primary"
          size="large"
          block
          autoFocus
          className="!mt-2"
          icon={<ArrowRightOutlined />}
          iconPosition="end"
          onClick={onClose}
        >
          Làm bài
        </Button>
      </Flex>
    </Modal>
  );
}
