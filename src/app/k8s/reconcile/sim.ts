export const NODES = ["node-1", "node-2", "node-3"];
export const TICK_MS = 600;

export type Phase = "Pending" | "Running" | "Terminating";
export type Pod = { id: number; node: number; phase: Phase; age: number };

export type Loop = {
  t: number;
  desired: number;
  pods: Pod[];
  nextId: number;
  log: string[];
  maxLive: number; // largest desired count reached by scaling up
  awaitingHeal: boolean; // a pod was killed and we have not converged yet
  healed: boolean;
  scaledDown: boolean;
};

export const makeLoop = (): Loop => ({
  t: 0,
  desired: 0,
  pods: [],
  nextId: 1,
  log: ["Deployment 'web' created with replicas: 0"],
  maxLive: 0,
  awaitingHeal: false,
  healed: false,
  scaledDown: false,
});

const live = (s: Loop) => s.pods.filter((p) => p.phase !== "Terminating");
export const running = (s: Loop) => s.pods.filter((p) => p.phase === "Running").length;
const push = (s: Loop, msg: string): string[] => [`[t+${s.t}] ${msg}`, ...s.log].slice(0, 40);

export function setDesired(s: Loop, desired: number): Loop {
  const d = Math.max(0, Math.min(9, desired));
  if (d === s.desired) return s;
  return {
    ...s,
    desired: d,
    log: push(s, `kubectl scale --replicas=${d}  (desired ${s.desired} → ${d})`),
  };
}

/** A pod crashes or its node loses it: it vanishes instantly. */
export function killPod(s: Loop, id: number): Loop {
  const pod = s.pods.find((p) => p.id === id);
  if (!pod || pod.phase === "Terminating") return s;
  return {
    ...s,
    pods: s.pods.filter((p) => p.id !== id),
    awaitingHeal: true,
    log: push(s, `pod web-${id} deleted/crashed  (actual ${live(s).length - 1}, desired ${s.desired})`),
  };
}

/** One pass of the ReplicaSet controller + kubelet. */
export function tick(s: Loop): Loop {
  const t = s.t + 1;
  let next: Loop = { ...s, t };
  let pods = s.pods.map((p) => ({ ...p, age: p.age + 1 }));

  // kubelet: Pending -> Running after 2 ticks, Terminating pods go away after 2 ticks
  pods = pods
    .map((p) => (p.phase === "Pending" && p.age >= 2 ? { ...p, phase: "Running" as Phase } : p))
    .filter((p) => !(p.phase === "Terminating" && p.age >= 2));
  next = { ...next, pods };

  // controller: compare desired with actual (non-terminating) and act
  const liveNow = live(next);
  if (liveNow.length < next.desired) {
    const add = next.desired - liveNow.length;
    const created: Pod[] = [];
    let id = next.nextId;
    const counts = NODES.map((_, n) => pods.filter((p) => p.node === n && p.phase !== "Terminating").length);
    for (let i = 0; i < add; i++) {
      const node = counts.indexOf(Math.min(...counts));
      counts[node]++;
      created.push({ id: id++, node, phase: "Pending", age: 0 });
    }
    next = {
      ...next,
      pods: [...pods, ...created],
      nextId: id,
      log: push(next, `controller: actual ${liveNow.length} < desired ${next.desired}, creating ${add} pod(s)`),
    };
  } else if (liveNow.length > next.desired) {
    const drop = liveNow.length - next.desired;
    const victims = new Set([...liveNow].sort((a, b) => b.id - a.id).slice(0, drop).map((p) => p.id));
    next = {
      ...next,
      pods: pods.map((p) => (victims.has(p.id) ? { ...p, phase: "Terminating" as Phase, age: 0 } : p)),
      scaledDown: true,
      log: push(next, `controller: actual ${liveNow.length} > desired ${next.desired}, terminating ${drop} pod(s)`),
    };
  }

  const r = running(next);
  const maxLive = Math.max(next.maxLive, r);
  let { awaitingHeal, healed } = next;
  if (awaitingHeal && r === next.desired && next.desired > 0) {
    awaitingHeal = false;
    healed = true;
    next = { ...next, log: push(next, `converged: actual ${r} == desired ${next.desired}`) };
  }
  return { ...next, maxLive, awaitingHeal, healed };
}
