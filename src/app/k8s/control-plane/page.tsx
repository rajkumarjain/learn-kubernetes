"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Aside, Btn, Notes, Panel, Quiz, SPLIT_CLASS, Shell, Tasks } from "../ui";
import { COMPS, Comp, STEPS } from "./sim";

const PLANES = [
  { id: "client", title: "Your machine" },
  { id: "control", title: "Control plane" },
  { id: "node", title: "Worker node" },
] as const;

export default function ControlPlaneLab() {
  const [step, setStep] = useState(-1);
  const [seen, setSeen] = useState<number[]>([]);
  const [auto, setAuto] = useState(false);

  const go = (n: number) => {
    setStep(n);
    setSeen((p) => (p.includes(n) ? p : [...p, n]));
  };

  useEffect(() => {
    if (!auto || step >= STEPS.length - 1) return;
    const id = setTimeout(() => go(step + 1), 1800);
    return () => clearTimeout(id);
  }, [auto, step]);

  const active: Comp[] = step >= 0 ? STEPS[step].active : [];
  const cur = step >= 0 ? STEPS[step] : null;
  const outputs = STEPS.slice(0, step + 1)
    .map((s) => s.out)
    .join("\n\n");

  return (
    <Shell
      title="Lab 2: The Life of kubectl apply"
      intro="One command touches six components. None of them calls another directly: they all watch the API server and react to changes."
    >
      <div className={SPLIT_CLASS}>
        <div className="min-w-0 space-y-6">
          <Panel title="Cluster components">
            <div className="mb-4 flex flex-wrap gap-2">
              <Btn onClick={() => go(Math.min(STEPS.length - 1, step + 1))} disabled={step >= STEPS.length - 1}>
                {step < 0 ? "Start: kubectl apply" : "Next step"}
              </Btn>
              <Btn
                onClick={() => {
                  setStep(-1);
                  setAuto(true);
                  setTimeout(() => go(0), 0);
                }}
              >
                Run all
              </Btn>
              <Btn onClick={() => { setStep(-1); setAuto(false); }}>Reset</Btn>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {PLANES.map((pl) => (
                <div key={pl.id} className="rounded-lg border border-slate-800 p-3">
                  <h3 className="mb-2 text-xs uppercase tracking-wide text-slate-500">{pl.title}</h3>
                  <div className="space-y-2">
                    {COMPS.filter((c) => c.plane === pl.id).map((c) => {
                      const on = active.includes(c.id);
                      return (
                        <motion.div
                          key={c.id}
                          animate={{ scale: on ? 1.03 : 1 }}
                          className={`rounded-md border px-3 py-2 text-sm ${
                            on ? "border-sky-400 bg-sky-500/20 text-slate-50" : "border-slate-800 bg-slate-900/60 text-slate-400"
                          }`}
                        >
                          <div className="font-medium">{c.name}</div>
                          <div className="mt-0.5 text-xs text-slate-500">{c.role}</div>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 min-h-16 rounded-md border border-slate-800 bg-slate-900/60 p-3 text-sm">
              {cur ? (
                <>
                  <div className="font-medium text-sky-400">{cur.title}</div>
                  <p className="mt-1 text-slate-300">{cur.text}</p>
                </>
              ) : (
                <p className="text-slate-500">Press &quot;Start&quot; to submit a Deployment and follow it through the system.</p>
              )}
            </div>
          </Panel>

          <Panel title="Terminal">
            <pre className="min-h-40 overflow-x-auto rounded bg-slate-950 p-3 font-mono text-xs leading-5 text-emerald-300/90">
              {outputs || "$ _"}
            </pre>
          </Panel>
        </div>

        <Aside>
          <Tasks
            lab="controlplane"
            tasks={[{ id: "all-steps", text: "Step through all 6 stages of the request.", done: STEPS.every((_, i) => seen.includes(i)) }]}
          />
          <Notes>
            <p>
              <b>etcd is the source of truth</b> and only the API server talks to it. If you lose the control plane, running pods
              keep running (kubelets are autonomous), but nothing new can be scheduled or healed.
            </p>
            <p>
              Controllers and kubelets use <b>watches</b>, a long-lived stream of changes, instead of polling. That is why a new pod
              appears in milliseconds.
            </p>
            <p>
              Try <code>kubectl get pods -w</code> in a real cluster during an apply to watch this unfold.
            </p>
          </Notes>
          <Quiz
            lab="controlplane"
            questions={[
              {
                q: "Which component decides which node a pod runs on?",
                options: ["kubelet", "kube-proxy", "Scheduler", "etcd"],
                answer: 2,
                why: "The scheduler binds unscheduled pods to nodes. The kubelet only runs what is assigned to it.",
              },
              {
                q: "Which components read and write etcd directly?",
                options: ["All of them", "Only the API server", "Scheduler and kubelet", "Only controllers"],
                answer: 1,
                why: "Everything else goes through the API server, which keeps access control and validation in one place.",
              },
            ]}
          />
        </Aside>
      </div>
    </Shell>
  );
}
