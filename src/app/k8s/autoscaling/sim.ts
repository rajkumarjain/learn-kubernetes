export const MIN = 1;
export const MAX = 6;
export const TARGET = 50; // target average CPU %
export const CAP = 100; // requests/sec a pod serves at 100% CPU
export const EVAL_EVERY = 3; // ticks (seconds) between HPA evaluations
export const SCALE_IN_WINDOW = 12; // ticks of calm required before scaling in
export const TICK_MS = 700;

export type Hpa = {
  t: number;
  load: number; // requests/sec
  ready: number;
  starting: number[]; // ticks left until each new pod is ready
  desiredShown: number;
  calm: number; // consecutive evaluations wanting fewer replicas
  log: string[];
  flags: { out: boolean; max: boolean; in: boolean };
  peak: number;
};

export const makeHpa = (): Hpa => ({
  t: 0,
  load: 80,
  ready: 1,
  starting: [],
  desiredShown: 1,
  calm: 0,
  log: ["HPA created: min=1 max=6 target=50% cpu"],
  flags: { out: false, max: false, in: false },
  peak: 1,
});

export const replicas = (s: Hpa) => s.ready + s.starting.length;
/** CPU is measured over ready pods only. */
export const cpuPct = (s: Hpa) => Math.min(250, Math.round((s.load / (s.ready * CAP)) * 100));
export const setLoad = (s: Hpa, load: number): Hpa => ({ ...s, load: Math.max(0, Math.min(1200, load)) });

const push = (s: Hpa, m: string) => [`[t+${s.t}s] ${m}`, ...s.log].slice(0, 30);

/** desired = ceil(current * currentMetric / targetMetric), clamped to [min, max]. */
export function evaluate(s: Hpa): Hpa {
  const cur = replicas(s);
  const cpu = cpuPct(s);
  const raw = Math.ceil((cur * cpu) / TARGET);
  const want = Math.max(MIN, Math.min(MAX, raw));
  const note = `HPA: cpu ${cpu}% vs target ${TARGET}% → ceil(${cur} × ${cpu}/${TARGET}) = ${raw}${raw !== want ? ` (clamped to ${want})` : ""}`;

  if (want > cur) {
    return {
      ...s,
      desiredShown: want,
      calm: 0,
      starting: [...s.starting, ...Array(want - cur).fill(3)],
      log: push(s, `${note}. Scale OUT ${cur} → ${want}`),
      flags: { ...s.flags, out: true, max: s.flags.max || want === MAX },
      peak: Math.max(s.peak, want),
    };
  }
  if (want < cur) {
    const calm = s.calm + 1;
    if (calm * EVAL_EVERY >= SCALE_IN_WINDOW) {
      const ready = Math.max(MIN, s.ready - (cur - want));
      return {
        ...s,
        ready,
        desiredShown: want,
        calm: 0,
        log: push(s, `${note}. Scale IN ${cur} → ${want} (stabilization window passed)`),
        flags: { ...s.flags, in: s.flags.in || s.peak > 1 },
      };
    }
    return { ...s, desiredShown: want, calm, log: push(s, `${note}. Wants ${want} but waiting for stabilization window`) };
  }
  return { ...s, desiredShown: want, calm: 0, log: push(s, `${note}. No change`) };
}

export function tick(s: Hpa, auto = true): Hpa {
  let n: Hpa = { ...s, t: s.t + 1 };
  const left = n.starting.map((x) => x - 1);
  const becameReady = left.filter((x) => x <= 0).length;
  n = { ...n, starting: left.filter((x) => x > 0), ready: n.ready + becameReady };
  if (becameReady) n = { ...n, log: push(n, `${becameReady} new pod(s) passed readiness and joined the Service`) };
  if (auto && n.t % EVAL_EVERY === 0) n = evaluate(n);
  return n;
}
