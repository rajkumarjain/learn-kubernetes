"use client";
import { useState } from "react";
import { Aside, Btn, Notes, Panel, Quiz, SPLIT_CLASS, Shell, Tasks } from "../ui";
import { SCENARIOS } from "./sim";

export default function DebugLab() {
  const [idx, setIdx] = useState(0);
  const [ran, setRan] = useState<Record<string, string[]>>({});
  const [solved, setSolved] = useState<Record<string, boolean>>({});
  const [wrong, setWrong] = useState<number | null>(null);

  const sc = SCENARIOS[idx];
  const history = ran[sc.id] ?? [];

  const exec = (id: string) => setRan((r) => ({ ...r, [sc.id]: [...(r[sc.id] ?? []), id] }));
  const guess = (i: number) => {
    if (i === sc.answer) {
      setSolved((s) => ({ ...s, [sc.id]: true }));
      setWrong(null);
    } else setWrong(i);
  };
  const keyRun = history.some((h) => sc.cmds.find((c) => c.id === h)?.key);

  const tasks = SCENARIOS.map((s) => ({
    id: s.id,
    text: `Diagnose "${s.title}" correctly.`,
    done: !!solved[s.id],
  }));

  return (
    <Shell
      title="Practice: Debug in the Right Order"
      intro="Work from the outside in: get (what is wrong?) → describe (what do events say?) → logs (what did the app say?). Pick the command that reveals the root cause, then name it."
    >
      <div className={SPLIT_CLASS}>
        <div className="min-w-0 space-y-6">
          <div className="flex flex-wrap gap-2">
            {SCENARIOS.map((s, i) => (
              <Btn key={s.id} active={i === idx} onClick={() => { setIdx(i); setWrong(null); }}>
                {solved[s.id] ? "✓ " : ""}{s.title}
              </Btn>
            ))}
          </div>

          <Panel title="Symptom">
            <p className="text-sm text-slate-300">{sc.symptom}</p>
          </Panel>

          <Panel title="Investigate">
            <div className="mb-4 flex flex-wrap gap-2">
              {sc.cmds.map((c) => (
                <Btn key={c.id} onClick={() => exec(c.id)} className="font-mono text-xs">
                  {c.cmd.replace(/ (web|api|big)-\S+/, " <pod>")}
                </Btn>
              ))}
              <Btn onClick={() => setRan((r) => ({ ...r, [sc.id]: [] }))}>Clear</Btn>
            </div>
            <pre className="min-h-48 overflow-x-auto whitespace-pre-wrap rounded bg-slate-950 p-3 font-mono text-xs leading-5 text-emerald-300/90">
              {history.length === 0 && <span className="text-slate-600">Run a command to gather evidence.</span>}
              {history.map((h, i) => {
                const c = sc.cmds.find((x) => x.id === h)!;
                return (
                  <span key={i}>
                    <span className="text-sky-300">$ {c.cmd}</span>
                    {"\n"}
                    {c.out}
                    {"\n\n"}
                  </span>
                );
              })}
            </pre>
          </Panel>

          <Panel title="What is the root cause?">
            <div className="space-y-1.5 text-sm">
              {sc.causes.map((c, i) => (
                <button
                  key={i}
                  onClick={() => guess(i)}
                  className={`block w-full rounded border px-3 py-1.5 text-left ${
                    solved[sc.id] && i === sc.answer
                      ? "border-emerald-600 bg-emerald-950/40"
                      : wrong === i
                        ? "border-red-600 bg-red-950/40"
                        : "border-slate-800 text-slate-400 hover:border-slate-600"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
            {!keyRun && wrong !== null && <p className="mt-2 text-xs text-amber-300">Guessing? Gather more evidence first.</p>}
            {solved[sc.id] && (
              <p className="mt-3 text-sm text-emerald-400">
                ✓ Correct. Fix: <code className="rounded bg-slate-800 px-1 text-slate-200">{sc.fix}</code>
              </p>
            )}
          </Panel>
        </div>

        <Aside>
          <Tasks lab="debug" tasks={tasks} />
          <Notes>
            <p>
              <b>Status tells you the category:</b> <code>ImagePullBackOff</code> = registry/tag, <code>CrashLoopBackOff</code> = the
              app exits, <code>Pending</code> = scheduling, <code>Running 0/1</code> = failing readiness probe.
            </p>
            <p>
              <code>describe</code> shows scheduler and kubelet events. <code>logs</code> shows the app. A crashing container needs{" "}
              <code>--previous</code> to see the last run.
            </p>
            <p>
              <code>kubectl get events --sort-by=.lastTimestamp</code> is the fastest cluster-wide view of recent trouble.
            </p>
          </Notes>
          <Quiz
            lab="debug"
            questions={[
              {
                q: "A pod is CrashLoopBackOff and `kubectl logs` is empty. What next?",
                options: ["Delete the node", "kubectl logs --previous", "Scale to 0", "Reinstall kubectl"],
                answer: 1,
                why: "The current container just restarted; the evidence is in the previous instance's logs.",
              },
              {
                q: "A pod is Pending. Where do you look first?",
                options: ["Container logs", "describe pod → Events (FailedScheduling)", "The Dockerfile", "etcd backups"],
                answer: 1,
                why: "An unscheduled pod has no container, so there are no logs. The scheduler explains itself in events.",
              },
            ]}
          />
        </Aside>
      </div>
    </Shell>
  );
}
