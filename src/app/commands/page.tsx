"use client";
import { useState } from "react";

const GROUPS: { title: string; cmds: [string, string][] }[] = [
  {
    title: "Cluster & context",
    cmds: [
      ["kubectl cluster-info", "Where is the control plane?"],
      ["kubectl get nodes -o wide", "Nodes, IPs and versions"],
      ["kubectl config get-contexts", "Which clusters can I talk to?"],
      ["kubectl api-resources", "Every object type the cluster knows"],
    ],
  },
  {
    title: "Workloads",
    cmds: [
      ["kubectl apply -f deployment.yaml", "Declare desired state"],
      ["kubectl get pods -o wide -w", "Watch pods and their nodes"],
      ["kubectl scale deploy/web --replicas=5", "Change replica count"],
      ["kubectl delete pod <name>", "Kill a pod; controller replaces it"],
    ],
  },
  {
    title: "Rollouts",
    cmds: [
      ["kubectl set image deploy/web web=app:v2", "Start a rolling update"],
      ["kubectl rollout status deploy/web", "Block until finished or failed"],
      ["kubectl rollout history deploy/web", "List revisions"],
      ["kubectl rollout undo deploy/web", "Roll back to previous revision"],
    ],
  },
  {
    title: "Debugging",
    cmds: [
      ["kubectl describe pod <name>", "Events, state, probes, requests"],
      ["kubectl logs <name> --previous", "Logs of the crashed instance"],
      ["kubectl get events --sort-by=.lastTimestamp", "Recent cluster events"],
      ["kubectl exec -it <name> -- sh", "Shell inside a container"],
      ["kubectl top pods", "Live CPU and memory (needs metrics-server)"],
    ],
  },
  {
    title: "Networking & access",
    cmds: [
      ["kubectl expose deploy/web --port=80 --target-port=8080", "Create a Service"],
      ["kubectl port-forward svc/web 8080:80", "Reach a service locally"],
      ["kubectl get endpoints web", "Which pod IPs back the Service?"],
      ["kubectl auth can-i delete pods --as dev", "Test an RBAC rule"],
    ],
  },
];

function CopyRow({ cmd, desc }: { cmd: string; desc: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {}
  };
  return (
    <button onClick={copy} className="flex w-full items-center justify-between gap-3 rounded border border-slate-800 px-3 py-2 text-left hover:border-blue-500">
      <span>
        <code className="font-mono text-xs text-sky-300">{cmd}</code>
        <span className="mt-0.5 block text-xs text-slate-500">{desc}</span>
      </span>
      <span className="shrink-0 text-xs text-slate-500">{copied ? "copied ✓" : "copy"}</span>
    </button>
  );
}

export default function Commands() {
  return (
    <main className="mx-auto max-w-5xl px-5 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">kubectl cheat sheet</h1>
      <p className="mt-2 text-slate-400">Click any command to copy it.</p>
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {GROUPS.map((g) => (
          <section key={g.title} className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
            <h2 className="mb-3 text-sm font-medium text-slate-300">{g.title}</h2>
            <div className="space-y-2">
              {g.cmds.map(([c, d]) => (
                <CopyRow key={c} cmd={c} desc={d} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
