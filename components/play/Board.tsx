"use client";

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
        return (
          <div
            key={index}
            style={{ gridRow: row + 1, gridColumn: col + 1 }}
            title={special ? SPECIAL_INFO[special].label : undefined}
            className={`relative flex min-w-0 flex-col overflow-hidden rounded-md border-2 p-0.5 ${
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
              <span className="absolute inset-0 flex items-center justify-center text-base opacity-60 sm:text-2xl">
                {SPECIAL_INFO[special].icon}
              </span>
            )}
            {/* Quân co giãn theo ô để ô nhỏ (điện thoại, bàn 60 ô) vẫn thấy đủ. */}
            <div className="absolute inset-0 flex flex-wrap content-center items-center justify-center gap-[4%] p-[10%]">
              {here.map((p) => (
                <span
                  key={p.id}
                  title={p.name}
                  className={`flex aspect-square animate-hop items-center justify-center rounded-full border border-white text-[8px] font-bold text-white shadow sm:border-2 sm:text-[10px] ${
                    p.id === currentId ? "z-10 ring-2 ring-gray-800" : ""
                  }`}
                  style={{ background: p.color, width: here.length > 4 ? "28%" : "42%" }}
                >
                  {p.name.charAt(0).toUpperCase()}
                </span>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
