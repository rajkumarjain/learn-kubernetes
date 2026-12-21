"use client";
import { useEffect, useState } from "react";
import { Aside, Btn, Notes, Panel, Quiz, SPLIT_CLASS, Shell, Stat, Tasks } from "../ui";
import { ClusterScene, Legend, PodKind } from "../scene";
import { Loop, NODES, TICK_MS, killPod, makeLoop, running, setDesired, tick } from "./sim";

export default function ReconcileLab() {
  const [s, setS] = useState<Loop>(makeLoop);
  const [run, setRun] = useState(true);

  useEffect(() => {
    if (!run) return;
    const id = setInterval(() => setS((x) => tick(x)), TICK_MS);
    return () => clearInterval(id);
  }, [run]);

  const actual = s.pods.filter((p) => p.phase !== "Terminating").length;
  const converged = actual === s.desired && running(s) === s.desired;

  const nodes = NODES.map((name, n) => ({
    name,
    pods: s.pods
      .filter((p) => p.node === n)
      .map((p) => ({
        id: `p${p.id}`,
        label: `pod-${p.id}`,
        kind: (p.phase === "Running" ? "ok" : p.phase === "Pending" ? "pending" : "term") as PodKind,
      })),
  }));

  const tasks = [
    { id: "scale-up", text: "Scale the Deployment to 3 replicas and wait until all 3 are Running.", done: s.maxLive >= 3 },
    { id: "self-heal", text: "Kill a running pod and watch the controller replace it without you doing anything.", done: s.healed },
    { id: "scale-down", text: "Scale down to 1 replica and watch the extra pods terminate.", done: s.scaledDown && s.desired === 1 && converged },
  ];

  return (
    <Shell
      title="Lab 1: Desired State & Reconciliation"
      intro="You don't tell Kubernetes what to do. You tell it what you want, and controllers loop forever comparing desired state with actual state, closing the gap."
    >
      <div className={SPLIT_CLASS}>
        <div className="min-w-0 space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Desired replicas" value={String(s.desired)} />
            <Stat label="Actual (non-terminating)" value={String(actual)} />
            <Stat label="Ready" value={`${running(s)} / ${s.desired}`} />
            <Stat label="State" value={converged ? "Converged" : "Reconciling…"} warn={!converged} />
          </div>

          <Panel title="Deployment: web">
            <div className="mb-4 flex flex-wrap gap-2">
              <Btn onClick={() => setS(setDesired(s, s.desired - 1))} disabled={s.desired === 0}>− replica</Btn>
              <Btn onClick={() => setS(setDesired(s, s.desired + 1))}>+ replica</Btn>
              <Btn onClick={() => setS(setDesired(s, 3))}>replicas: 3</Btn>
              <Btn
                onClick={() => {
                  const r = s.pods.filter((p) => p.phase === "Running");
                  if (r.length) setS(killPod(s, r[Math.floor(Math.random() * r.length)].id));
                }}
                disabled={running(s) === 0}
              >
                💥 Kill a random pod
              </Btn>
              <Btn onClick={() => setRun(!run)}>{run ? "Pause" : "Resume"}</Btn>
              <Btn onClick={() => setS(makeLoop())}>Reset</Btn>
            </div>
            <ClusterScene nodes={nodes} />
            <Legend kinds={["ok", "pending", "term"]} />
          </Panel>

          <Panel title="Controller log">
            <pre className="h-52 overflow-y-auto rounded bg-slate-950 p-3 font-mono text-xs leading-5 text-emerald-300/90">
              {s.log.join("\n")}
            </pre>
          </Panel>
        </div>

        <Aside>
          <Tasks lab="reconcile" tasks={tasks} />
          <Notes>
            <p>
              A <b>Deployment</b> owns a <b>ReplicaSet</b>, which owns <b>Pods</b>. The ReplicaSet controller runs a loop:
              <i> observe → diff → act</i>. It never says &quot;start pod 4&quot;. It says &quot;I see 2, I want 3, create 1&quot;.
            </p>
            <p>
              That is why scripts like <code>docker run</code> in a loop are fragile and a declarative spec is not: the system keeps
              enforcing it after you walk away, including after node failures.
            </p>
            <p>
              Scaling down picks victims too. Real clusters prefer to delete pods that are not Ready, then newer ones.
            </p>
          </Notes>
          <Quiz
            lab="reconcile"
            questions={[
              {
                q: "A pod crashes and nobody runs a command. What brings it back?",
                options: ["The kubelet restarts the whole node", "The ReplicaSet controller sees actual < desired and creates a pod", "etcd re-sends the old pod", "kubectl apply runs on a timer"],
                answer: 1,
                why: "Controllers continuously reconcile. A missing pod is just a diff to close.",
              },
              {
                q: "Which is the declarative way to get 5 pods?",
                options: ["Run 5 start scripts", "Set replicas: 5 in the spec", "Log into 5 nodes", "Restart the cluster 5 times"],
                answer: 1,
                why: "You declare the end state; Kubernetes owns the how.",
              },
            ]}
          />
        </Aside>
      </div>
    </Shell>
  );
}
