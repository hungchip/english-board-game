"use client";

import { HomeOutlined, ReloadOutlined } from "@ant-design/icons";
import { Button, Result, Table } from "antd";
import { useEffect } from "react";
import { formatDuration } from "@/lib/format";
import type { Player } from "@/lib/game/types";
import { LinkButton, Modal } from "../ui";

export function WinScreen({
  winner,
  players,
  size,
  duration,
  onReplay,
}: {
  winner: Player;
  players: Player[];
  size: number;
  /** Thời gian cả ván (ms). */
  duration: number;
  onReplay: () => void;
}) {
  useEffect(() => {
    let cancelled = false;
    import("canvas-confetti").then(({ default: confetti }) => {
      if (cancelled) return;
      confetti({ particleCount: 150, spread: 90, origin: { y: 0.6 } });
      setTimeout(() => !cancelled && confetti({ particleCount: 100, spread: 120, origin: { y: 0.4 } }), 600);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const ranking = [...players].sort((a, b) => b.position - a.position);

  return (
    <Modal width={640}>
      <Result
        className="!p-0"
        icon={<span className="text-6xl">🏆</span>}
        title={
          <span className="text-3xl font-extrabold" style={{ color: winner.color }}>
            {winner.name} chiến thắng!
          </span>
        }
        subTitle={
          <>
            ⏱ Thời gian ván: <b className="tabular-nums text-gray-900">{formatDuration(duration)}</b>
          </>
        }
      />
      <Table<Player>
        className="mt-6"
        size="small"
        pagination={false}
        rowKey="id"
        dataSource={ranking}
        columns={[
          {
            title: "Người chơi",
            key: "name",
            render: (_, p) => (
              <span className="flex items-center gap-2 font-bold">
                <span className="size-3 rounded-full" style={{ background: p.color }} />
                {p.name}
              </span>
            ),
          },
          { title: "Vị trí", key: "pos", align: "center", render: (_, p) => `${p.position}/${size}` },
          {
            title: "Đúng",
            dataIndex: "correct",
            align: "center",
            render: (v: number) => <span className="text-green-600">{v}</span>,
          },
          {
            title: "Sai",
            dataIndex: "wrong",
            align: "center",
            render: (v: number) => <span className="text-red-600">{v}</span>,
          },
          { title: "Chuỗi đôi", dataIndex: "bestStreak", align: "center" },
        ]}
      />
      <div className="mt-6 grid grid-cols-2 gap-2">
        <LinkButton href="/" size="large" icon={<HomeOutlined />}>
          Về trang chủ
        </LinkButton>
        <Button type="primary" size="large" icon={<ReloadOutlined />} onClick={onReplay}>
          Chơi lại
        </Button>
      </div>
    </Modal>
  );
}
