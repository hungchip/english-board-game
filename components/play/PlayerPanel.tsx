"use client";

import { List, Tag, Tooltip } from "antd";
import type { Player } from "@/lib/game/types";

export function PlayerPanel({ players, currentId, size }: { players: Player[]; currentId: string; size: number }) {
  return (
    <List
      size="small"
      split={false}
      dataSource={players}
      rowKey="id"
      renderItem={(p, i) => {
        const current = p.id === currentId;
        return (
          <List.Item className={`!rounded-lg !px-2 ${current ? "bg-orange-100" : ""}`}>
            <span className="flex min-w-0 flex-1 items-center gap-2">
              <span className="w-4 text-right text-xs text-gray-400">{i + 1}</span>
              <span className="size-4 shrink-0 rounded-full" style={{ background: p.color }} />
              <span className={`min-w-0 flex-1 truncate ${current ? "font-extrabold" : "font-bold"}`}>{p.name}</span>
              {p.skipNext && (
                <Tooltip title="Mất lượt kế tiếp">
                  <span>⛔</span>
                </Tooltip>
              )}
              {p.doubleStreak > 0 && (
                <Tooltip title="Chuỗi đôi">
                  <Tag color="volcano" bordered={false} className="!me-0">
                    🔥{p.doubleStreak}
                  </Tag>
                </Tooltip>
              )}
              <span className="text-sm tabular-nums text-gray-600">
                {p.position}/{size}
              </span>
            </span>
          </List.Item>
        );
      }}
    />
  );
}
