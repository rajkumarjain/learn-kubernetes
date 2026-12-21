"use client";
import { useEffect, useState } from "react";
import { ClusterScene, Legend, PodKind } from "./k8s/scene";
import { NODES, TICK_MS, killPod, makeLoop, running, setDesired, tick } from "./k8s/reconcile/sim";

/** Self-playing demo: 3 replicas, and a random pod is killed every few seconds. */
export default function HeroDemo() {
  const [s, setS] = useState(() => setDesired(makeLoop(), 3));

  useEffect(() => {
    const id = setInterval(() => setS((x) => tick(x)), TICK_MS);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      setS((x) => {
        const r = x.pods.filter((p) => p.phase === "Running");
        return r.length === x.desired && r.length > 0 ? killPod(x, r[Math.floor(Math.random() * r.length)].id) : x;
      });
    }, 5500);
    return () => clearInterval(id);
  }, []);

  const nodes = NODES.map((name, n) => ({
    name,
    pods: s.pods
      .filter((p) => p.node === n)
      .map((p) => ({ id: `p${p.id}`, kind: (p.phase === "Running" ? "ok" : p.phase === "Pending" ? "pending" : "term") as PodKind })),
  }));

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
      <div className="mb-2 flex items-center justify-between text-xs text-slate-400">
        <span>
          desired <b className="text-slate-100">{s.desired}</b> · ready <b className="text-slate-100">{running(s)}</b>
        </span>
        <span className="text-slate-500">a pod is killed every ~5s</span>
      </div>
      <ClusterScene nodes={nodes} />
      <Legend kinds={["ok", "pending", "term"]} />
      <pre className="mt-3 h-20 overflow-hidden rounded bg-slate-950 p-2 font-mono text-[11px] leading-4 text-emerald-300/90">
        {s.log.slice(0, 4).join("\n")}
      </pre>
    </div>
  );
}
