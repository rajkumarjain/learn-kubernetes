import Link from "next/link";
import ArchitectureDiagram from "./architecture-diagram";
import HeroDemo from "./hero-demo";
import { labs } from "./k8s/labs";

const PROBLEMS = [
  { t: "Containers are not enough", d: "Docker runs a container. It does not restart it on another machine, spread it across nodes, roll out a new version safely or give it a stable address." },
  { t: "Declare, don't script", d: "You describe the end state in YAML. Controllers continuously compare it with reality and fix the difference, forever." },
  { t: "One API for everything", d: "Pods, networking, storage, config and access control are all objects in the same API, stored in etcd, watched by controllers." },
];

const PLANE = [
  { n: "API Server", d: "Single front door. AuthN, AuthZ, validation." },
  { n: "etcd", d: "Source of truth for all cluster state." },
  { n: "Scheduler", d: "Assigns each new pod to a node." },
  { n: "Controller Manager", d: "Runs reconcile loops (Deployment, ReplicaSet, Node…)." },
  { n: "kubelet", d: "Node agent. Starts the pods assigned to it." },
  { n: "kube-proxy", d: "Programs Service routing rules on each node." },
];

export default function Home() {
  return (
    <main>
      <section className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-14 lg:grid-cols-2">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-blue-400">Interactive course</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">Kubernetes, made visible.</h1>
          <p className="mt-4 max-w-xl text-slate-400">
            Eight hands-on labs where you break a cluster on purpose and watch it respond: pods healing, schedulers refusing, rollouts
            stalling, networks being locked down. No cluster needed, everything runs in your browser.
          </p>
          <div className="mt-6 flex gap-3">
            <Link href="/k8s/reconcile" className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500">
              Start Lab 1
            </Link>
            <Link href="/labs" className="rounded-md border border-slate-700 px-4 py-2 text-sm text-slate-200 hover:bg-slate-800">
              All labs
            </Link>
          </div>
        </div>
        <HeroDemo />
      </section>

      <section className="mx-auto max-w-7xl px-5 py-10">
        <h2 className="text-2xl font-semibold">Why Kubernetes exists</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {PROBLEMS.map((p) => (
            <div key={p.t} className="rounded-xl border border-slate-800 bg-slate-900/50 p-5">
              <h3 className="font-medium">{p.t}</h3>
              <p className="mt-2 text-sm text-slate-400">{p.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-10">
        <h2 className="text-2xl font-semibold">Anatomy of a cluster</h2>
        <p className="mt-2 max-w-2xl text-sm text-slate-400">
          A <b className="text-slate-200">control plane</b> decides what should happen. <b className="text-slate-200">Worker nodes</b> run
          your pods. They only ever talk through the API server.
        </p>
        <div className="mt-5">
          <ArchitectureDiagram />
        </div>
        <div className="mt-5 grid gap-4 md:grid-cols-[2fr_1fr]">
          <div className="rounded-xl border border-blue-500/40 p-4">
            <h3 className="mb-3 text-xs uppercase tracking-wide text-blue-400">Control plane</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              {PLANE.slice(0, 4).map((c) => (
                <div key={c.n} className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
                  <div className="text-sm font-medium">{c.n}</div>
                  <div className="mt-1 text-xs text-slate-400">{c.d}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-xl border border-emerald-500/40 p-4">
            <h3 className="mb-3 text-xs uppercase tracking-wide text-emerald-400">Every worker node</h3>
            <div className="space-y-3">
              {PLANE.slice(4).map((c) => (
                <div key={c.n} className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
                  <div className="text-sm font-medium">{c.n}</div>
                  <div className="mt-1 text-xs text-slate-400">{c.d}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-10 pb-16">
        <h2 className="text-2xl font-semibold">The labs</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {labs.map((l) => (
            <Link key={l.id} href={l.href} className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 transition hover:border-blue-500">
              <h3 className="font-medium">{l.title}</h3>
              <p className="mt-2 text-sm text-slate-400">{l.summary}</p>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
