import { Suspense } from "react";
import SetupScreen from "@/components/setup/SetupScreen";
import { Loading } from "@/components/ui";

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-8 lg:max-w-6xl">
      <h1 className="mb-6 text-3xl font-extrabold text-orange-600">Tạo ván mới</h1>
      <Suspense fallback={<Loading />}>
        <SetupScreen />
      </Suspense>
    </main>
  );
}
