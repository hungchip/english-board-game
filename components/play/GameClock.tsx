"use client";

import { useEffect, useState } from "react";
import { formatDuration } from "@/lib/format";

/** Thời gian đã chơi của cả ván; dừng lại khi có người về đích. */
export function GameClock({ startedAt, finishedAt }: { startedAt: number; finishedAt: number | null }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (finishedAt !== null) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [finishedAt]);
  return <>{formatDuration((finishedAt ?? now) - startedAt)}</>;
}
