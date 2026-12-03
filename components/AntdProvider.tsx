"use client";

// antd v5 cần bản vá này để chạy đúng trên React 19.
import "@ant-design/v5-patch-for-react-19";
import { ConfigProvider } from "antd";
import viVN from "antd/locale/vi_VN";
import type { ReactNode } from "react";

export default function AntdProvider({ children }: { children: ReactNode }) {
  return (
    <ConfigProvider
      locale={viVN}
      theme={{
        token: {
          colorPrimary: "#f97316",
          colorLink: "#ea580c",
          borderRadius: 10,
          fontFamily: "var(--font-nunito), system-ui, sans-serif",
          fontSize: 15,
        },
        components: {
          Button: { fontWeight: 700 },
          Modal: { borderRadiusLG: 18 },
        },
      }}
    >
      {/* Không dùng <App> của antd: nó gọi Date.now() lúc render (Next.js chặn khi prerender) và game không cần message/notification. */}
      {children}
    </ConfigProvider>
  );
}
