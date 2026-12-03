"use client";

import { extractStyle, StyleProvider } from "@ant-design/cssinjs";
import CacheEntity from "@ant-design/cssinjs/es/Cache";
import { useServerInsertedHTML } from "next/navigation";
import { useId, useState, type ReactNode } from "react";

/**
 * Gom style của antd khi render phía server và chèn vào <head>, giống
 * AntdRegistry của @ant-design/nextjs-registry. Khác ở chỗ: createCache() của
 * cssinjs gọi Math.random() ngay lúc render, mà Next.js (cacheComponents) chặn
 * điều đó khi prerender. Ở đây tạo cache trực tiếp với id ổn định từ useId().
 */
export default function AntdRegistry({ children }: { children: ReactNode }) {
  const id = useId();
  const [cache] = useState(() => new CacheEntity(id.replace(/[^a-zA-Z0-9]/g, "")));

  useServerInsertedHTML(() => {
    const styleText = extractStyle(cache, { plain: true, once: true });
    if (styleText.includes('.data-ant-cssinjs-cache-path{content:"";}')) return null;
    return (
      <style
        id="antd-cssinjs"
        // Đặt trước style antd sinh ra phía client.
        data-rc-order="prepend"
        data-rc-priority="-1000"
        dangerouslySetInnerHTML={{ __html: styleText }}
      />
    );
  });

  // layer: bọc style antd trong @layer antd (thứ tự layer khai báo ở app/globals.css).
  return (
    <StyleProvider cache={cache} layer>
      {children}
    </StyleProvider>
  );
}
