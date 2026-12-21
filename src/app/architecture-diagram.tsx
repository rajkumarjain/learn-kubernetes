"use client";
import { Box, PALETTE, makeProj } from "./k8s/iso";

const P_API_ETCD = "M320,195 C360,150 360,80 400,70";
const P_API_SCHED = "M320,210 C360,210 360,150 400,150";
const P_API_CM = "M320,225 C360,240 360,270 400,270";
const P_KUBECTL = "M130,210 H190";
const P_NODE1 = "M255,240 V405 H575 V60 H615";
const P_NODE2 = "M255,240 V405 H575 V300 H615";

const FLOWS: { path: string; dur: number; begin: number; color: string }[] = [
  { path: P_KUBECTL, dur: 2.4, begin: 0, color: "#38bdf8" },
  { path: P_API_ETCD, dur: 2.4, begin: 0.6, color: "#a78bfa" },
  { path: P_API_CM, dur: 2.4, begin: 1.2, color: "#fbbf24" },
  { path: P_API_SCHED, dur: 2.4, begin: 1.8, color: "#fbbf24" },
  { path: P_NODE1, dur: 4.8, begin: 0.4, color: "#4ade80" },
  { path: P_NODE2, dur: 4.8, begin: 2.8, color: "#4ade80" },
];

function Comp({ x, y, w, h, title, sub, accent }: { x: number; y: number; w: number; h: number; title: string; sub: string; accent?: boolean }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={8} fill="var(--slab-top)" stroke={accent ? "var(--info)" : "var(--slab-stroke)"} strokeWidth={accent ? 2 : 1.2}>
        {accent && <animate attributeName="stroke-opacity" values="1;0.35;1" dur="2.4s" repeatCount="indefinite" />}
      </rect>
      <text x={x + w / 2} y={y + h / 2 - 2} textAnchor="middle" fontSize={12} fontWeight={700} fill="var(--ink-hi)">
        {title}
      </text>
      <text x={x + w / 2} y={y + h / 2 + 13} textAnchor="middle" fontSize={9.5} fill="var(--ink-mid)">
        {sub}
      </text>
    </g>
  );
}

function WorkerNode({ y, name, pods }: { y: number; name: string; pods: number }) {
  const p = makeProj(0, 0);
  return (
    <g>
      <rect x={600} y={y} width={280} height={190} rx={10} fill="none" stroke="var(--ok)" strokeOpacity={0.6} strokeWidth={1.5} strokeDasharray="5 4" />
      <text x={615} y={y + 20} fontSize={11} fontWeight={700} fill="var(--ok)">
        {name}
      </text>
      <Comp x={615} y={y + 40} w={105} h={44} title="kubelet" sub="runs pods" />
      <Comp x={615} y={y + 100} w={105} h={44} title="kube-proxy" sub="service rules" />
      <text x={810} y={y + 20} textAnchor="middle" fontSize={10} fill="var(--ink-mid)">
        container runtime
      </text>
      {Array.from({ length: pods }, (_, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const ox = 775 + col * 70;
        const oy = y + 60 + row * 60;
        return (
          <g key={i} transform={`translate(${ox} ${oy})`}>
            <Box p={p} x={0} y={0} w={22} d={22} h={16} pal={PALETTE.green} sw={0.9} />
            <text x={0} y={30} textAnchor="middle" fontSize={10} fontWeight={700} fill="var(--ink-hi)">
              pod
            </text>
          </g>
        );
      })}
    </g>
  );
}

export default function ArchitectureDiagram() {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-3">
      <svg viewBox="0 0 900 450" className="w-full" role="img" aria-label="Kubernetes architecture: kubectl, control plane and worker nodes with animated request flow">
        {/* kubectl */}
        <Comp x={20} y={185} w={110} h={50} title="kubectl" sub="you" />

        {/* control plane */}
        <rect x={170} y={20} width={380} height={410} rx={12} fill="none" stroke="var(--info)" strokeOpacity={0.6} strokeWidth={1.5} strokeDasharray="5 4" />
        <text x={185} y={42} fontSize={11} fontWeight={700} fill="var(--info)">
          CONTROL PLANE
        </text>

        {/* connector lines */}
        {[P_KUBECTL, P_API_ETCD, P_API_SCHED, P_API_CM, P_NODE1, P_NODE2].map((d) => (
          <path key={d} d={d} fill="none" stroke="var(--line)" strokeWidth={1.4} strokeDasharray="3 4" />
        ))}

        <Comp x={190} y={180} w={130} h={60} title="API Server" sub="front door" accent />
        <Comp x={400} y={45} w={130} h={50} title="etcd" sub="cluster state" />
        <Comp x={400} y={125} w={130} h={50} title="Scheduler" sub="picks a node" />
        <Comp x={400} y={245} w={130} h={50} title="Controller Mgr" sub="reconcile loops" />
        <text x={400} y={370} fontSize={10} fill="var(--ink-mid)">
          all components talk only
        </text>
        <text x={400} y={384} fontSize={10} fill="var(--ink-mid)">
          through the API server
        </text>

        <WorkerNode y={20} name="WORKER NODE 1" pods={3} />
        <WorkerNode y={240} name="WORKER NODE 2" pods={2} />

        {/* animated packets */}
        {FLOWS.map((f, i) => (
          <circle key={i} r={4.5} fill={f.color} stroke="var(--background)" strokeWidth={1}>
            <animateMotion dur={`${f.dur}s`} begin={`${f.begin}s`} repeatCount="indefinite" path={f.path} />
            <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.1;0.9;1" dur={`${f.dur}s`} begin={`${f.begin}s`} repeatCount="indefinite" />
          </circle>
        ))}
      </svg>
      <ol className="mt-2 grid gap-x-6 gap-y-1 px-2 pb-1 text-xs text-slate-400 sm:grid-cols-2">
        <li><span className="text-sky-400">●</span> kubectl sends the YAML to the API server</li>
        <li><span className="text-violet-400">●</span> The API server stores desired state in etcd</li>
        <li><span className="text-amber-400">●</span> Controllers create pods; the scheduler picks nodes</li>
        <li><span className="text-emerald-400">●</span> Each kubelet starts the pods assigned to it</li>
      </ol>
    </div>
  );
}
