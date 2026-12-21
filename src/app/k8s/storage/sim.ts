/** A pod writes a file into two places: its container filesystem, and a mounted PVC. */
export type Vol = { ephemeral: string[]; persistent: string[] };

export type Store = {
  pod: { id: number; node: 1 | 2; up: boolean };
  vol: Vol;
  pvcNode: 1; // a ReadWriteOnce volume here lives in the zone of node-1
  nodeDown: boolean;
  nextFile: number;
  log: string[];
  flags: { lose: boolean; keep: boolean; nodeFail: boolean };
};

export const makeStore = (): Store => ({
  pod: { id: 1, node: 1, up: true },
  vol: { ephemeral: [], persistent: [] },
  pvcNode: 1,
  nodeDown: false,
  nextFile: 1,
  log: ["Pod db-1 running on node-1 with PVC data-db (RWO, 1Gi)"],
  flags: { lose: false, keep: false, nodeFail: false },
});

const push = (s: Store, m: string) => [m, ...s.log].slice(0, 20);

export function write(s: Store): Store {
  if (!s.pod.up) return s;
  const f = `row-${s.nextFile}.dat`;
  return {
    ...s,
    nextFile: s.nextFile + 1,
    vol: { ephemeral: [...s.vol.ephemeral, f], persistent: [...s.vol.persistent, f] },
    log: push(s, `wrote ${f} to /tmp (container) and /data (PVC)`),
  };
}

/** Container crashes or is replaced: new container, writable layer is gone, PVC reattached. */
export function restart(s: Store): Store {
  const lost = s.vol.ephemeral.length;
  const keptN = s.vol.persistent.length;
  return {
    ...s,
    pod: { ...s.pod, id: s.pod.id + 1, up: true },
    vol: { ephemeral: [], persistent: s.vol.persistent },
    log: push(s, `pod restarted as db-${s.pod.id + 1}: /tmp lost ${lost} file(s), /data kept ${keptN}`),
    flags: {
      ...s.flags,
      lose: s.flags.lose || lost > 0,
      keep: s.flags.keep || keptN > 0,
    },
  };
}

/** node-1 dies. The pod is rescheduled; an RWO volume can only attach to its own zone/node. */
export function failNode(s: Store): Store {
  return {
    ...s,
    nodeDown: true,
    pod: { ...s.pod, up: false },
    vol: { ...s.vol, ephemeral: [] },
    log: push(s, "node-1 failed. Pod is Pending: its PVC is bound to a volume attached in node-1's zone"),
  };
}

/** Recovering the node (or detaching the volume) lets the pod come back with its data. */
export function recover(s: Store): Store {
  if (!s.nodeDown) return s;
  return {
    ...s,
    nodeDown: false,
    pod: { id: s.pod.id + 1, node: 1, up: true },
    log: push(s, `node-1 recovered. db-${s.pod.id + 1} attached the PVC: ${s.vol.persistent.length} file(s) intact`),
    flags: { ...s.flags, nodeFail: s.flags.nodeFail || s.vol.persistent.length > 0 },
  };
}
