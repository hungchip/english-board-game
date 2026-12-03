const PIPS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

export function Die({ value, rolling }: { value: number; rolling?: boolean }) {
  return (
    <div
      className={`grid size-14 grid-cols-3 grid-rows-3 gap-0.5 rounded-xl border-2 border-gray-300 bg-white p-2 shadow-md ${
        rolling ? "animate-shake" : ""
      }`}
      role="img"
      aria-label={`Xúc xắc ${value}`}
    >
      {Array.from({ length: 9 }, (_, i) => (
        <span key={i} className={`m-auto size-2.5 rounded-full ${PIPS[value]?.includes(i) ? "bg-gray-800" : ""}`} />
      ))}
    </div>
  );
}

export function DicePair({ values, rolling }: { values: number[]; rolling?: boolean }) {
  return (
    <div className="flex justify-center gap-3">
      {values.map((v, i) => (
        <Die key={i} value={v} rolling={rolling} />
      ))}
    </div>
  );
}
