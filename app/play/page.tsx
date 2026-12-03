import { Suspense } from "react";
import PlayScreen from "@/components/play/PlayScreen";
import { Loading } from "@/components/ui";

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-7xl px-3 py-4 sm:px-4">
      <Suspense fallback={<Loading text="Đang tải ván chơi…" />}>
        <PlayScreen />
      </Suspense>
    </main>
  );
}
