import type { Metadata } from "next";
import { Nunito } from "next/font/google";
import AntdProvider from "@/components/AntdProvider";
import AntdRegistry from "@/components/AntdRegistry";
import "./globals.css";

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin", "vietnamese"],
});

export const metadata: Metadata = {
  title: "English Board Game",
  description: "Board game học tiếng Anh: tung xúc xắc, làm bài tập, về đích trước để thắng.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className={`${nunito.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">
        <AntdRegistry>
          <AntdProvider>{children}</AntdProvider>
        </AntdRegistry>
      </body>
    </html>
  );
}
