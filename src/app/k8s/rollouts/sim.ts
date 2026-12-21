export const REPLICAS = 4;
export const MAX_SURGE = 1;
export const MAX_UNAVAILABLE = 1;
export const TICK_MS = 700;

export type PodState = "starting" | "ready" | "failing" | "terminating";
export type Pod = { id: number; ver: 1 | 2; state: PodState; age: number };

export type Rollout = {
  t: number;
  target: 1 | 2;
  badV2: boolean; // v2 never passes its readiness probe
  pods: Pod[];
  nextId: number;
  log: string[];
  history: number[]; // revisions deployed
  flags: { rollout: boolean; bad: boolean; rollback: boolean };
  minAvailable: number;
};

const push = (s: Rollout, m: string) => [`[t+${s.t}] ${m}`, ...s.log].slice(0, 40);

export const makeRollout = (): Rollout => ({
  t: 0,
  target: 1,
  badV2: false,
  nextId: REPLICAS + 1,
  pods: Array.from({ length: REPLICAS }, (_, i) => ({ id: i + 1, ver: 1 as const, state: "ready" as PodState, age: 9 })),
  log: ["Deployment web at revision 1 (v1), 4/4 ready"],
  history: [1],
  flags: { rollout: false, bad: false, rollback: false },
  minAvailable: REPLICAS,
});

export const ready = (s: Rollout) => s.pods.filter((p) => p.state === "ready").length;
export const total = (s: Rollout) => s.pods.filter((p) => p.state !== "terminating").length;
const count = (s: Rollout, v: 1 | 2, st?: PodState) => s.pods.filter((p) => p.ver === v && (st ? p.state === st : p.state !== "terminating")).length;
export const done = (s: Rollout) => count(s, s.target) === REPLICAS && count(s, s.target, "ready") === REPLICAS && count(s, s.target === 1 ? 2 : 1) === 0;
export const stuck = (s: Rollout) => s.target === 2 && s.badV2 && s.pods.some((p) => p.ver === 2 && p.state === "failing");

export function deploy(s: Rollout, bad: boolean): Rollout {
  if (s.target === 2) return s;
  return { ...s, target: 2, badV2: bad, history: [...s.history, 2], log: push(s, `kubectl set image web=app:v2  (revision ${s.history.length + 1})${bad ? "  [v2 is broken]" : ""}`) };
}

export function rollback(s: Rollout): Rollout {
  if (s.target === 1) return s;
  return {
    ...s,
    target: 1,
    badV2: false,
    flags: { ...s.flags, rollback: s.flags.rollback || stuck(s) },
    log: push(s, "kubectl rollout undo deployment/web  → target v1"),
  };
}

/** One controller + kubelet pass of a RollingUpdate with maxSurge=1, maxUnavailable=1. */
export function tick(s: Rollout): Rollout {
  const t = s.t + 1;
  let pods = s.pods.map((p) => ({ ...p, age: p.age + 1 }));

  // kubelet / readiness probe
  pods = pods
    .map((p) => {
      if (p.state === "starting" && p.age >= 2) {
        if (p.ver === 2 && s.badV2) return { ...p, state: "failing" as PodState };
        return { ...p, state: "ready" as PodState };
      }
      return p;
    })
    .filter((p) => !(p.state === "terminating" && p.age >= 2));

  let n: Rollout = { ...s, t, pods };
  const old = (n.target === 1 ? 2 : 1) as 1 | 2;
  let nextId = n.nextId;

  // surge: create new-version pods while total (non-terminating) < REPLICAS + MAX_SURGE and new count < REPLICAS
  const newCount = () => n.pods.filter((p) => p.ver === n.target && p.state !== "terminating").length;
  const totalNow = () => n.pods.filter((p) => p.state !== "terminating").length;
  while (newCount() < REPLICAS && totalNow() < REPLICAS + MAX_SURGE && !stuckFailing(n)) {
    n = { ...n, pods: [...n.pods, { id: nextId++, ver: n.target, state: "starting", age: 0 }], log: push(n, `create pod web-${nextId - 1} (v${n.target})`) };
  }

  // scale down old pods while keeping at least REPLICAS - MAX_UNAVAILABLE ready
  for (const p of [...n.pods].filter((p) => p.ver === old && p.state !== "terminating")) {
    const readyNow = n.pods.filter((x) => x.state === "ready").length;
    const canDrop = p.state !== "ready" || readyNow - 1 >= REPLICAS - MAX_UNAVAILABLE;
    if (canDrop) {
      n = { ...n, pods: n.pods.map((x) => (x.id === p.id ? { ...x, state: "terminating", age: 0 } : x)), log: push(n, `terminate old pod web-${p.id} (v${old})`) };
    }
  }

  const minAvailable = Math.min(n.minAvailable, n.pods.filter((p) => p.state === "ready").length);
  const flags = { ...n.flags };
  if (n.target === 2 && !n.badV2 && done(n)) flags.rollout = true;
  if (n.target === 2 && n.badV2 && n.pods.some((p) => p.ver === 2 && p.state === "failing")) flags.bad = true;
  if (n.target === 1 && done(n) && s.flags.bad && n.history.length > 1) flags.rollback = true;

  return { ...n, nextId, minAvailable, flags, log: n.log };
}

/** A rollout halts once new pods fail readiness: the Deployment will not kill more old pods. */
function stuckFailing(s: Rollout) {
  return s.target === 2 && s.pods.filter((p) => p.ver === 2 && p.state === "failing").length >= MAX_SURGE;
}
