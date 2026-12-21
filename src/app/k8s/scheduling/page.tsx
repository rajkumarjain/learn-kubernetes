"use client";
import { useState } from "react";
import { Aside, Btn, Notes, Panel, Quiz, SPLIT_CLASS, Shell, Tasks } from "../ui";
import { ClusterScene, Legend } from "../scene";
import { Cluster, NODE_SPECS, Verdict, evaluate, makeCluster, schedule, used } from "./sim";

export default function SchedulingLab() {
  const [c, setC] = useState<Cluster>(makeCluster);
  const [cpu, setCpu] = useState(1);
  const [mem, setMem] = useState(2);
  const [tol, setTol] = useState(false);
  const [verdicts, setVerdicts] = useState<Verdict[] | null>(null);

  const preview = evaluate(c, { cpu, mem, tol });

  const nodes = NODE_SPECS.map((n, i) => ({
    name: n.name,
    tainted: n.taint,
    note: `cpu ${used(c, i).cpu}/${n.cpu}  mem ${used(c, i).mem}/${n.mem}Gi`,
    pods: c.placed[i].map((p) => ({ id: `p${p.id}`, kind: "ok" as const })),
  }));

  const tasks = [
    { id: "place", text: "Schedule a pod and see which node the scheduler picks.", done: c.flags.placed },
    { id: "pending", text: "Request more CPU than any node has free to get a Pending pod (try 5 CPU without toleration).", done: c.flags.pending },
    { id: "toleration", text: "Enable 'tolerates gpu taint' and land a pod on gpu-node.", done: c.flags.toleration },
  ];

  return (
    <Shell
      title="Lab 4: Scheduling & Resources"
      intro="Every pod declares what it needs (requests). The scheduler only places it on a node with that much unreserved capacity and no taint it does not tolerate."
    >
      <div className={SPLIT_CLASS}>
        <div className="min-w-0 space-y-6">
          <Panel title="Pod to schedule">
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="text-sm text-slate-300">
                CPU request: <b>{cpu}</b> core{cpu > 1 ? "s" : ""}
                <input type="range" min={1} max={8} value={cpu} onChange={(e) => setCpu(+e.target.value)} className="mt-1 block w-full" />
              </label>
              <label className="text-sm text-slate-300">
                Memory request: <b>{mem}</b> Gi
                <input type="range" min={1} max={16} value={mem} onChange={(e) => setMem(+e.target.value)} className="mt-1 block w-full" />
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-300">
                <input type="checkbox" checked={tol} onChange={(e) => setTol(e.target.checked)} />
                tolerates gpu taint
              </label>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Btn
                onClick={() => {
                  const r = schedule(c, { cpu, mem, tol });
                  setC(r.next);
                  setVerdicts(r.verdicts);
                }}
              >
                Schedule pod
              </Btn>
              <Btn onClick={() => { setC(makeCluster()); setVerdicts(null); }}>Reset</Btn>
            </div>
          </Panel>

          <Panel title="Cluster">
            <ClusterScene nodes={nodes} />
            <Legend kinds={["ok"]} />
            {c.pending.length > 0 && (
              <p className="mt-3 text-sm text-amber-300">⏳ {c.pending.length} pod(s) stuck Pending: nothing fits.</p>
            )}
          </Panel>

          <div className="grid gap-6 md:grid-cols-2">
            <Panel title={verdicts ? "Last scheduling decision" : "Would it fit? (live preview)"}>
              <ul className="space-y-1.5 text-xs">
                {(verdicts ?? preview).map((v) => (
                  <li key={v.node} className={`rounded border px-2 py-1.5 ${v.ok ? "border-emerald-700 bg-emerald-950/30" : "border-slate-800 text-slate-400"}`}>
                    <b className="text-slate-200">{v.node}</b>: {v.ok ? `fits, score ${v.score}` : v.reason}
                  </li>
                ))}
              </ul>
            </Panel>
            <Panel title="Events">
              <pre className="h-40 overflow-auto whitespace-pre-wrap rounded bg-slate-950 p-3 font-mono text-xs leading-5 text-emerald-300/90">
                {c.log.join("\n") || "No events yet"}
              </pre>
            </Panel>
          </div>
        </div>

        <Aside>
          <Tasks lab="scheduling" tasks={tasks} />
          <Notes>
            <p>
              <b>Requests</b> are what the scheduler reserves; <b>limits</b> are enforced at runtime. Exceed a memory limit and the
              container is OOMKilled; exceed a CPU limit and it is merely throttled.
            </p>
            <p>
              A <b>taint</b> on a node repels pods. A <b>toleration</b> on a pod only <i>permits</i> landing there; use{" "}
              <code>nodeSelector</code> or affinity if you also want to <i>require</i> it.
            </p>
            <p>
              Pending with &quot;Insufficient cpu&quot; means requests are too large or the cluster is full, not that the node is
              actually busy. Reservations count, not live usage.
            </p>
          </Notes>
          <Quiz
            lab="scheduling"
            questions={[
              {
                q: "The scheduler places pods based on…",
                options: ["Live CPU usage", "Resource requests", "Resource limits", "Image size"],
                answer: 1,
                why: "Requests are reserved capacity. Live usage is invisible to the scheduler.",
              },
              {
                q: "A pod tolerates a GPU taint. Is it guaranteed to run on the GPU node?",
                options: ["Yes", "No, it merely may; add a nodeSelector/affinity to require it", "Only if it requests a GPU", "Only in kube-system"],
                answer: 1,
                why: "Tolerations allow, they do not attract.",
              },
            ]}
          />
        </Aside>
      </div>
    </Shell>
  );
}
