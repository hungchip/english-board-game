"use client";

import { Modal as AntModal, Button, type ButtonProps } from "antd";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useHotkeys } from "@/lib/useHotkeys";

/**
 * Nút antd dạng link. Chuyển trang phía client (không tải lại trang) để giữ ván
 * đang chơi trong bộ nhớ; vẫn là thẻ <a href> nên mở tab mới được.
 */
export function LinkButton({ href, ...props }: Omit<ButtonProps, "href"> & { href: string }) {
  const router = useRouter();
  return (
    <Button
      {...props}
      href={href}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        router.push(href);
      }}
    />
  );
}

/**
 * Popup luôn mở khi được render; đóng bằng cách không render nữa.
 * Enter/Esc do useHotkeys xử lý (tắt phím Esc mặc định của antd).
 * Render tại chỗ (getContainer={false}) để khi Next.js ẩn trang (Activity) thì popup ẩn theo.
 */
export function Modal({
  children,
  onEnter,
  onEscape,
  width = 560,
}: {
  children: ReactNode;
  /** Phím Enter. */
  onEnter?: () => void;
  /** Phím Esc. */
  onEscape?: () => void;
  width?: number;
}) {
  useHotkeys({ onEnter, onEscape });
  return (
    <AntModal
      open
      centered
      footer={null}
      closable={false}
      maskClosable={false}
      keyboard={false}
      width={width}
      getContainer={false}
    >
      {children}
    </AntModal>
  );
}

/**
 * Fallback của Suspense nên phải cố định khi prerender. Không dùng antd <Spin>
 * vì nó gọi Date.now() lúc render (Next.js chặn).
 */
export function Loading({ text = "Đang tải…" }: { text?: string }) {
  return (
    <div className="flex flex-col items-center gap-3 p-10 text-gray-500">
      <span className="size-8 animate-spin rounded-full border-4 border-orange-200 border-t-orange-500" />
      {text}
    </div>
  );
}
