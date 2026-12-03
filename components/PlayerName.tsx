import type { ReactNode } from "react";

/** In đậm tên người chơi xuất hiện trong một câu (dùng cho diễn biến ván). */
export function WithBoldNames({ text, names }: { text: string; names: string[] }) {
  const escaped = [...names]
    .sort((a, b) => b.length - a.length)
    .map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!escaped.length) return text;
  const parts = text.split(new RegExp(`(${escaped.join("|")})`, "g"));
  return parts.map<ReactNode>((part, i) => (names.includes(part) ? <b key={i}>{part}</b> : part));
}
