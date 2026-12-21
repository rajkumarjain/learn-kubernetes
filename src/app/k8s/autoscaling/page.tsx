"use client";
import { useEffect, useState } from "react";
import { Aside, Btn, Notes, Panel, Quiz, SPLIT_CLASS, Shell, Stat, Tasks } from "../ui";
import { ClusterScene, Legend } from "../scene";
import { Hpa, MAX, MIN, TARGET, TICK_MS, cpuPct, makeHpa, replicas, setLoad, tick } from "./sim";

export default function AutoscalingLab() {
  const [s, setS] = useState<Hpa>(makeHpa);
  const [run, setRun] = useState(true);

  useEffect(() => {
    if (!run) return;
    const id = setInterval(() => setS((x) => tick(x)), TICK_MS);
    return () => clearInterval(id);
  }, [run]);

  const cpu = cpuPct(s);
  const over = cpu > TARGET;
  const pods = [
    ...Array.from({ length: s.ready }, (_, i) => ({ id: `r${i}`, kind: "ok" as const })),
    ...s.starting.map((_, i) => ({ id: `s${i}`, kind: "pending" as const })),
  ];
  const nodes = [0, 1, 2].map((n) => ({
    name: `node-${n + 1}`,
    pods: pods.filter((_, i) => i % 3 === n),
  }));

  const tasks = [
    { id: "scale-out", text: "Raise traffic until the HPA adds replicas.", done: s.flags.out },
    { id: "max", text: `Push load so high that replicas hit maxReplicas (${MAX}) and CPU stays above target.`, done: s.flags.max },
    { id: "scale-in", text: "Drop traffic and wait for the HPA to scale back in (it is deliberately slow).", done: s.flags.in },
  ];

  return (
    <Shell
      title="Lab 5: Autoscaling with HPA"
      intro="The HorizontalPodAutoscaler compares average CPU to a target and sets replicas = ceil(current × usage ÷ target). Scaling out is eager; scaling in waits to avoid flapping."
    >
      <div className={SPLIT_CLASS}>
        <div className="min-w-0 space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Traffic" value={`${s.load} req/s`} />
            <Stat label="Avg CPU (target 50%)" value={`${cpu}%`} warn={over} />
            <Stat label="Ready pods" value={`${s.ready}`} />
            <Stat label={`Replicas (${MIN}–${MAX})`} value={`${replicas(s)}`} />
          </div>

          <Panel title="Deployment: web + HPA">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <Btn onClick={() => setS(setLoad(s, s.load - 100))}>− traffic</Btn>
              <Btn onClick={() => setS(setLoad(s, s.load + 100))}>+ traffic</Btn>
              <Btn onClick={() => setS(setLoad(s, 500))}>Spike (500)</Btn>
              <Btn onClick={() => setS(setLoad(s, 1000))}>Flood (1000)</Btn>
              <Btn onClick={() => setS(setLoad(s, 80))}>Quiet (80)</Btn>
              <Btn onClick={() => setRun(!run)}>{run ? "Pause" : "Resume"}</Btn>
              <Btn onClick={() => setS(makeHpa())}>Reset</Btn>
            </div>
            <div className="mb-4">
              <div className="mb-1 flex justify-between text-xs text-slate-500">
                <span>CPU</span>
                <span>target {TARGET}%</span>
              </div>
              <div className="relative h-4 overflow-hidden rounded bg-slate-800">
                <div className={`h-full transition-all ${over ? "bg-red-500" : "bg-emerald-500"}`} style={{ width: `${Math.min(100, cpu)}%` }} />
                <div className="absolute inset-y-0 w-0.5 bg-sky-400" style={{ left: `${TARGET}%` }} />
              </div>
            </div>
            <ClusterScene nodes={nodes} />
            <Legend kinds={["ok", "pending"]} />
          </Panel>

          <Panel title="HPA events">
            <pre className="h-48 overflow-y-auto whitespace-pre-wrap rounded bg-slate-950 p-3 font-mono text-xs leading-5 text-emerald-300/90">
              {s.log.join("\n")}
            </pre>
          </Panel>
        </div>

        <Aside>
          <Tasks lab="hpa" tasks={tasks} />
          <Notes>
            <p>
              The HPA checks every ~15s in real clusters (3s here). New pods are not counted until they pass their readiness probe, so
              a spike is felt for a bit before capacity arrives.
            </p>
            <p>
              HPA measures CPU <b>relative to requests</b>. If a pod has no CPU request, the percentage is undefined and the HPA
              cannot scale it.
            </p>
            <p>
              Scale-in has a stabilization window (default 5 minutes) so a brief dip does not remove capacity you will need again.
            </p>
          </Notes>
          <Quiz
            lab="hpa"
            questions={[
              {
                q: "4 pods run at 100% CPU with a 50% target. What does the HPA ask for?",
                options: ["5 pods", "6 pods", "8 pods", "4 pods"],
                answer: 2,
                why: "ceil(4 × 100 / 50) = 8, if maxReplicas allows it.",
              },
              {
                q: "Why does the HPA wait before scaling in?",
                options: ["It is slow", "To avoid flapping when load briefly dips", "Pods cannot be deleted quickly", "Billing rules"],
                answer: 1,
                why: "The stabilization window prevents thrashing between scale-in and scale-out.",
              },
            ]}
          />
        </Aside>
      </div>
    </Shell>
  );
}
