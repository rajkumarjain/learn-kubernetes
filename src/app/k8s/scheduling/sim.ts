export type NodeSpec = { name: string; cpu: number; mem: number; taint: boolean };
export type Placed = { id: number; cpu: number; mem: number; tol: boolean };

export const NODE_SPECS: NodeSpec[] = [
  { name: "node-1", cpu: 4, mem: 8, taint: false },
  { name: "node-2", cpu: 4, mem: 8, taint: false },
  { name: "gpu-node", cpu: 8, mem: 32, taint: true },
];

export type Cluster = {
  placed: Placed[][]; // per node
  pending: Placed[];
  nextId: number;
  log: string[];
  flags: { placed: boolean; pending: boolean; toleration: boolean };
};

export const makeCluster = (): Cluster => ({
  placed: NODE_SPECS.map(() => []),
  pending: [],
  nextId: 1,
  log: [],
  flags: { placed: false, pending: false, toleration: false },
});

export const used = (c: Cluster, n: number) => ({
  cpu: c.placed[n].reduce((a, p) => a + p.cpu, 0),
  mem: c.placed[n].reduce((a, p) => a + p.mem, 0),
});

export type Verdict = { node: string; ok: boolean; reason: string; score: number };

/** Filter then score, like kube-scheduler. */
export function evaluate(c: Cluster, req: { cpu: number; mem: number; tol: boolean }): Verdict[] {
  return NODE_SPECS.map((n, i) => {
    const u = used(c, i);
    const freeCpu = n.cpu - u.cpu;
    const freeMem = n.mem - u.mem;
    if (n.taint && !req.tol) return { node: n.name, ok: false, reason: "untolerated taint gpu=true:NoSchedule", score: 0 };
    if (freeCpu < req.cpu) return { node: n.name, ok: false, reason: `Insufficient cpu (free ${freeCpu}, need ${req.cpu})`, score: 0 };
    if (freeMem < req.mem) return { node: n.name, ok: false, reason: `Insufficient memory (free ${freeMem}Gi, need ${req.mem}Gi)`, score: 0 };
    const score = Math.round(((freeCpu - req.cpu) / n.cpu + (freeMem - req.mem) / n.mem) * 50);
    return { node: n.name, ok: true, reason: "fits", score };
  });
}

export function schedule(c: Cluster, req: { cpu: number; mem: number; tol: boolean }): { next: Cluster; verdicts: Verdict[] } {
  const verdicts = evaluate(c, req);
  const pod: Placed = { id: c.nextId, ...req };
  const fit = verdicts.filter((v) => v.ok).sort((a, b) => b.score - a.score);

  if (fit.length === 0) {
    const summary = verdicts.map((v) => v.reason).join("; ");
    return {
      verdicts,
      next: {
        ...c,
        nextId: c.nextId + 1,
        pending: [...c.pending, pod],
        flags: { ...c.flags, pending: true },
        log: [`pod-${pod.id} Pending: 0/${NODE_SPECS.length} nodes available: ${summary}`, ...c.log].slice(0, 20),
      },
    };
  }
  const idx = NODE_SPECS.findIndex((n) => n.name === fit[0].node);
  const placed = c.placed.map((l, i) => (i === idx ? [...l, pod] : l));
  return {
    verdicts,
    next: {
      ...c,
      placed,
      nextId: c.nextId + 1,
      flags: {
        ...c.flags,
        placed: true,
        toleration: c.flags.toleration || (NODE_SPECS[idx].taint && req.tol),
      },
      log: [`pod-${pod.id} → ${fit[0].node} (score ${fit[0].score})`, ...c.log].slice(0, 20),
    },
  };
}
