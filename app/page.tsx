import { Suspense } from "react";
import HomeScreen from "@/components/HomeScreen";
import { Loading } from "@/components/ui";

export default function Page() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-8 px-4 py-10">
      <header className="text-center">
        <p className="text-6xl">🎲📚</p>
        <h1 className="mt-3 text-4xl font-extrabold text-orange-600">English Board Game</h1>
        <p className="mt-2 text-gray-600">Tung xúc xắc, làm bài tập tiếng Anh, về đích trước để chiến thắng!</p>
      </header>

      <Suspense fallback={<Loading />}>
        <HomeScreen />
      </Suspense>
    </main>
  );
}
