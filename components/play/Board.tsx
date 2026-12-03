"use client";

import { Tooltip } from "antd";
import { useMemo } from "react";
import { spiralLayout } from "@/lib/game/board";
import { SPECIAL_INFO } from "@/lib/game/constants";
import type { Player, SpecialCell } from "@/lib/game/types";

export function Board({
  size,
  specialCells,
  players,
  shown,
  currentId,
}: {
  size: number;
  specialCells: Record<number, SpecialCell>;
  players: Player[];
  /** Vị trí đang hiển thị (đang chạy animation có thể khác vị trí thật). */
  shown: Record<string, number>;
  currentId: string;
}) {
  const { side, cells } = useMemo(() => spiralLayout(size), [size]);

  return (
    <div
      className="mx-auto grid aspect-square gap-1 rounded-2xl bg-amber-100 p-2 sm:gap-1.5 sm:p-3"
      style={{
        gridTemplateColumns: `repeat(${side}, minmax(0, 1fr))`,
        gridTemplateRows: `repeat(${side}, minmax(0, 1fr))`,
        maxWidth: "min(100%, calc(100dvh - 4rem))",
      }}
    >
      {cells.map(({ row, col }, index) => {
        const special = specialCells[index];
        const isStart = index === 0;
        const isFinish = index === size;
        const here = players.filter((p) => shown[p.id] === index);
        const hasCurrent = here.some((p) => p.id === currentId);
        return (
          <div
            key={index}
            style={{ gridRow: row + 1, gridColumn: col + 1 }}
            // Ô có người đang tới lượt nổi lên trên để mũi tên không bị ô bên cạnh che.
            className={`relative flex min-w-0 flex-col rounded-md border-2 p-0.5 ${hasCurrent ? "z-20" : ""} ${
              isStart
                ? "border-green-500 bg-green-100"
                : isFinish
                  ? "border-yellow-500 bg-yellow-200"
                  : special
                    ? "border-purple-300 bg-purple-50"
                    : "border-amber-300 bg-white"
            }`}
          >
            <span className="text-[9px] font-bold leading-none text-gray-400 sm:text-[11px]">
              {isStart ? "🚩" : isFinish ? "🏁" : index}
            </span>
            {special && (
              <Tooltip title={SPECIAL_INFO[special].label}>
                <span className="absolute inset-0 flex items-center justify-center text-base opacity-60 sm:text-2xl">
                  {SPECIAL_INFO[special].icon}
                </span>
              </Tooltip>
            )}
            {/* Quân co giãn theo ô để ô nhỏ (điện thoại, bàn 60 ô) vẫn thấy đủ. */}
            {/* pointer-events-none để rê chuột vào phần trống của ô vẫn thấy tooltip ô đặc biệt. */}
            <div className="pointer-events-none absolute inset-0 flex flex-wrap content-center items-center justify-center gap-[4%] p-[10%]">
              {here.map((p) => {
                const current = p.id === currentId;
                return (
                  <Tooltip key={p.id} title={<b>{p.name}</b>}>
                    <span
                      className={`pointer-events-auto relative flex aspect-square animate-hop cursor-default items-center justify-center rounded-full border border-white text-[8px] font-bold text-white shadow sm:border-2 sm:text-[10px] ${
                        current ? "z-10 ring-2 ring-gray-800" : ""
                      }`}
                      style={{ background: p.color, width: here.length > 4 ? "28%" : "42%" }}
                    >
                      {p.name.charAt(0).toUpperCase()}
                      {current && <TurnPointer color={p.color} />}
                    </span>
                  </Tooltip>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Tam giác nhún lên xuống phía trên quân của người đang tới lượt. */
function TurnPointer({ color }: { color: string }) {
  return (
    <span className="pointer-events-none absolute bottom-full left-1/2 mb-0.5 -translate-x-1/2" aria-hidden>
      <svg viewBox="0 0 20 16" className="block h-3 w-4 animate-bounce drop-shadow sm:h-4 sm:w-5">
        <path d="M2 2 H18 L10 14 Z" fill={color} stroke="white" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    </span>
  );
}
