"use client";
import { useState } from "react";
import { Aside, Btn, Notes, Panel, Quiz, SPLIT_CLASS, Shell, Stat, Tasks } from "../ui";
import { BACKENDS, Route, Source, SvcType, Tier, policyYaml, reach, route, yamlFor } from "./sim";

const TYPES: SvcType[] = ["ClusterIP", "NodePort", "LoadBalancer"];

export default function ServicesLab() {
  const [type, setType] = useState<SvcType>("ClusterIP");
  const [rr, setRr] = useState(0);
  const [last, setLast] = useState<Route | null>(null);
  const [hits, setHits] = useState<number[]>(Array(BACKENDS).fill(0));
  const [flags, setFlags] = useState<Record<string, boolean>>({});
  const [policy, setPolicy] = useState(false);
  const [probe, setProbe] = useState<{ from: Tier; ok: boolean; why: string } | null>(null);

  const flag = (k: string) => setFlags((f) => ({ ...f, [k]: true }));

  const send = (source: Source) => {
    const r = route(type, source, rr);
    setLast(r);
    if (r.ok && r.backend !== null) {
      setRr(rr + 1);
      setHits((h) => h.map((n, i) => (i === r.backend ? n + 1 : n)));
    }
    if (type === "ClusterIP" && source === "internet" && !r.ok) flag("clusterip");
    if (type === "LoadBalancer" && source === "internet" && r.ok) flag("lb");
  };

  const test = (from: Tier) => {
    const r = reach(from, "db", policy);
    setProbe({ from, ...r });
    if (policy && !r.ok && from === "frontend") flag("block");
    if (policy && r.ok && from === "api") flag("allow");
  };

  const tasks = [
    { id: "clusterip", text: "Send a request from the internet to a ClusterIP service and see it fail.", done: !!flags.clusterip },
    { id: "lb", text: "Switch to LoadBalancer and get a request through from the internet.", done: !!flags.lb },
    { id: "block", text: "Apply the NetworkPolicy, then test frontend → db. It must be blocked.", done: !!flags.block },
    { id: "allow", text: "With the policy on, test api → db. It must still work.", done: !!flags.allow },
  ];

  return (
    <Shell
      title="Lab 3: Services & NetworkPolicy"
      intro="Pods are ephemeral and their IPs change. A Service gives them a stable address and load balances. A NetworkPolicy then decides who may talk to whom."
    >
      <div className={SPLIT_CLASS}>
        <div className="min-w-0 space-y-6">
          <div className="grid grid-cols-3 gap-3">
            {hits.map((h, i) => (
              <Stat key={i} label={`web-pod-${i + 1} requests`} value={String(h)} />
            ))}
          </div>

          <Panel title="Service routing">
            <div className="mb-4 flex flex-wrap gap-2">
              {TYPES.map((t) => (
                <Btn key={t} active={type === t} onClick={() => { setType(t); setLast(null); }}>
                  {t}
                </Btn>
              ))}
              <span className="mx-1 w-px bg-slate-800" />
              <Btn onClick={() => send("internet")}>Send from internet</Btn>
              <Btn onClick={() => send("pod")}>Send from a pod</Btn>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <h3 className="mb-2 text-xs uppercase tracking-wide text-slate-500">Packet path</h3>
                {last ? (
                  <ol className="space-y-1 text-sm">
                    {last.hops.map((h, i) => (
                      <li
                        key={i}
                        className={`rounded border px-3 py-1.5 ${
                          h.startsWith("✕")
                            ? "border-red-600 bg-red-950/40 text-red-300"
                            : i === last.hops.length - 1
                              ? "border-emerald-600 bg-emerald-950/40"
                              : "border-slate-800"
                        }`}
                      >
                        {i > 0 && <span className="mr-2 text-slate-600">→</span>}
                        {h}
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="text-sm text-slate-500">Send a request to see which hops it takes.</p>
                )}
                {last && <p className={`mt-3 text-xs ${last.ok ? "text-slate-400" : "text-red-400"}`}>{last.reason}</p>}
              </div>
              <div>
                <h3 className="mb-2 text-xs uppercase tracking-wide text-slate-500">service.yaml</h3>
                <pre className="overflow-x-auto rounded bg-slate-950 p-3 font-mono text-xs leading-5 text-sky-300">{yamlFor(type)}</pre>
              </div>
            </div>
          </Panel>

          <Panel title="NetworkPolicy on the database">
            <div className="mb-4 flex flex-wrap gap-2">
              <Btn active={policy} onClick={() => { setPolicy(!policy); setProbe(null); }}>
                {policy ? "Policy applied ✓" : "Apply policy"}
              </Btn>
              <Btn onClick={() => test("frontend")}>frontend → db</Btn>
              <Btn onClick={() => test("api")}>api → db</Btn>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2 text-sm">
                {(["frontend", "api", "db"] as Tier[]).map((t) => (
                  <div
                    key={t}
                    className={`rounded border px-3 py-2 ${
                      probe && probe.from === t
                        ? probe.ok ? "border-emerald-600 bg-emerald-950/40" : "border-red-600 bg-red-950/40"
                        : t === "db" && policy ? "border-sky-500 bg-sky-500/10" : "border-slate-800"
                    }`}
                  >
                    <b>{t}</b> {t === "db" && policy && <span className="text-xs text-sky-400">🔒 isolated by policy</span>}
                  </div>
                ))}
                {probe && (
                  <p className={`text-xs ${probe.ok ? "text-emerald-400" : "text-red-400"}`}>
                    {probe.ok ? "✓ connected" : "✕ blocked"}: {probe.why}
                  </p>
                )}
              </div>
              <pre className="overflow-x-auto rounded bg-slate-950 p-3 font-mono text-xs leading-5 text-sky-300">{policyYaml}</pre>
            </div>
          </Panel>
        </div>

        <Aside>
          <Tasks lab="services" tasks={tasks} />
          <Notes>
            <p>
              A Service selects pods by <b>label</b>, not by name, so replacing pods never changes the address. Types stack:
              LoadBalancer includes NodePort, which includes ClusterIP.
            </p>
            <p>
              For HTTP you usually want an <b>Ingress</b> in front of one ClusterIP service per app, instead of paying for a cloud
              load balancer per service.
            </p>
            <p>
              NetworkPolicy is <b>allow-list based</b>: a pod with no policy accepts everything, but once any policy selects it, only
              what is listed gets in. Enforcement needs a CNI that supports it (Calico, Cilium).
            </p>
          </Notes>
          <Quiz
            lab="services"
            questions={[
              {
                q: "You need a database reachable only inside the cluster. Which Service type?",
                options: ["LoadBalancer", "NodePort", "ClusterIP", "ExternalName"],
                answer: 2,
                why: "ClusterIP is the default and is not exposed outside the cluster.",
              },
              {
                q: "No NetworkPolicy exists in a namespace. What can pods reach?",
                options: ["Nothing", "Only same-node pods", "Everything", "Only Services"],
                answer: 2,
                why: "Default is allow-all. Isolation starts only when a policy selects a pod.",
              },
            ]}
          />
        </Aside>
      </div>
    </Shell>
  );
}
