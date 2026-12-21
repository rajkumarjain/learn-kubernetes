"use client";
import { useEffect, useState } from "react";
import { Aside, Btn, Notes, Panel, Quiz, SPLIT_CLASS, Shell, Stat, Tasks } from "../ui";
import { ClusterScene, Legend, PodKind } from "../scene";
import { REPLICAS, Rollout, TICK_MS, deploy, makeRollout, ready, rollback, stuck, tick } from "./sim";

export default function RolloutLab() {
  const [s, setS] = useState<Rollout>(makeRollout);
  const [run, setRun] = useState(true);

  useEffect(() => {
    if (!run) return;
    const id = setInterval(() => setS((x) => tick(x)), TICK_MS);
    return () => clearInterval(id);
  }, [run]);

  const kind = (p: Rollout["pods"][number]): PodKind =>
    p.state === "terminating" ? "term" : p.state === "failing" ? "bad" : p.state === "starting" ? "pending" : p.ver === 2 ? "new" : "old";

  const nodes = [0, 1, 2].map((n) => ({
    name: `node-${n + 1}`,
    pods: s.pods.filter((p) => p.id % 3 === n).map((p) => ({ id: `p${p.id}`, kind: kind(p) })),
  }));

  const serving = ready(s);
  const tasks = [
    { id: "rollout", text: "Deploy a healthy v2 and let it finish with no dip below 3 ready pods.", done: s.flags.rollout && s.minAvailable >= REPLICAS - 1 },
    { id: "bad-image", text: "Deploy a broken v2 and watch the rollout stall instead of taking the site down.", done: s.flags.bad },
    { id: "rollback", text: "Run rollback and return fully to v1.", done: s.flags.rollback },
  ];

  return (
    <Shell
      title="Lab 6: Rolling Updates & Rollback"
      intro="A Deployment swaps pods gradually: surge a few new ones, wait for readiness, then retire old ones. A failing readiness probe stops the rollout before users feel it."
    >
      <div className={SPLIT_CLASS}>
        <div className="min-w-0 space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Target version" value={`v${s.target}`} />
            <Stat label="Ready (serving traffic)" value={`${serving} / ${REPLICAS}`} warn={serving < REPLICAS - 1} />
            <Stat label="Lowest ready seen" value={String(s.minAvailable)} />
            <Stat label="Status" value={stuck(s) ? "Rollout stuck" : s.target === 2 ? "Progressing" : "Stable"} warn={stuck(s)} />
          </div>

          <Panel title="Deployment: web (maxSurge 1, maxUnavailable 1)">
            <div className="mb-4 flex flex-wrap gap-2">
              <Btn onClick={() => setS(deploy(s, false))} disabled={s.target === 2}>Deploy v2</Btn>
              <Btn onClick={() => setS(deploy(s, true))} disabled={s.target === 2}>Deploy broken v2</Btn>
              <Btn onClick={() => setS(rollback(s))} disabled={s.target === 1}>kubectl rollout undo</Btn>
              <Btn onClick={() => setRun(!run)}>{run ? "Pause" : "Resume"}</Btn>
              <Btn onClick={() => setS(makeRollout())}>Reset</Btn>
            </div>
            <ClusterScene nodes={nodes} />
            <Legend kinds={["old", "new", "pending", "bad", "term"]} />
            {stuck(s) && (
              <p className="mt-3 rounded border border-red-700 bg-red-950/40 p-2 text-sm text-red-300">
                New pods never become Ready, so the Deployment refuses to remove more old pods. {serving} pods are still serving. Run the rollback.
              </p>
            )}
          </Panel>

          <Panel title="Rollout events">
            <pre className="h-48 overflow-y-auto rounded bg-slate-950 p-3 font-mono text-xs leading-5 text-emerald-300/90">{s.log.join("\n")}</pre>
          </Panel>
        </div>

        <Aside>
          <Tasks lab="rollouts" tasks={tasks} />
          <Notes>
            <p>
              <b>Readiness probe</b> decides whether a pod receives Service traffic and whether a rollout may continue.{" "}
              <b>Liveness probe</b> decides whether the kubelet restarts the container. Mixing them up causes restart storms.
            </p>
            <p>
              Each Deployment revision is a ReplicaSet kept around, which is why <code>kubectl rollout undo</code> is quick: it just
              scales the old ReplicaSet back up.
            </p>
            <p>
              Useful: <code>kubectl rollout status deploy/web</code>, <code>rollout history</code>, and{" "}
              <code>progressDeadlineSeconds</code> to mark a stalled rollout as failed for CI.
            </p>
          </Notes>
          <Quiz
            lab="rollouts"
            questions={[
              {
                q: "A new version's pods fail their readiness probe. What happens to users?",
                options: ["All traffic goes to the broken pods", "Old pods keep serving; the rollout stalls", "The cluster auto-rolls back", "The Service is deleted"],
                answer: 1,
                why: "Unready pods get no traffic and block further old-pod removal. Rollback is still a manual or CI decision.",
              },
              {
                q: "Which probe failing causes a container restart?",
                options: ["Readiness", "Startup only", "Liveness", "None"],
                answer: 2,
                why: "Liveness failure makes the kubelet restart the container; readiness only removes it from endpoints.",
              },
            ]}
          />
        </Aside>
      </div>
    </Shell>
  );
}
