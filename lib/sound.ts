let context: AudioContext | null = null;

function tone(freq: number, duration: number, delay = 0, type: OscillatorType = "sine", volume = 0.15) {
  context ??= new AudioContext();
  const ctx = context;
  // Trình duyệt có thể để AudioContext ở trạng thái "suspended" nếu tạo lúc chưa có thao tác người dùng.
  if (ctx.state === "suspended") void ctx.resume();
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration);
}

const SOUNDS = {
  dice: () => [0, 1, 2, 3, 4, 5].forEach((i) => tone(300 + ((i * 137) % 400), 0.05, i * 0.08, "square", 0.05)),
  step: () => tone(660, 0.07, 0, "triangle", 0.1),
  correct: () => {
    tone(523, 0.12);
    tone(784, 0.2, 0.12);
  },
  wrong: () => {
    tone(220, 0.2, 0, "sawtooth", 0.06);
    tone(165, 0.3, 0.18, "sawtooth", 0.06);
  },
  // Chuông "ding-dong" báo đến lượt người chơi.
  turn: () => {
    tone(880, 0.25, 0, "sine", 0.12);
    tone(659, 0.35, 0.18, "sine", 0.12);
  },
  // Tíc tắc đếm ngược 10 giây cuối.
  tick: () => tone(1200, 0.04, 0, "square", 0.06),
  tock: () => tone(900, 0.04, 0, "square", 0.06),
  special: () => [440, 554, 659].forEach((f, i) => tone(f, 0.1, i * 0.07, "triangle")),
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.22, i * 0.14)),
};

export type SoundName = keyof typeof SOUNDS;

export function playSound(name: SoundName, enabled: boolean) {
  if (!enabled) return;
  try {
    SOUNDS[name]();
  } catch {
    // Trình duyệt không hỗ trợ Web Audio: bỏ qua.
  }
}
