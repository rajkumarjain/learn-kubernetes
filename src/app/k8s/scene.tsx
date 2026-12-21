"use client";
import { Box, PALETTE, Palette, isoStyles, makeProj } from "./iso";

export type PodKind = "ok" | "pending" | "bad" | "new" | "old" | "term";
export type ScenePod = { id: string; kind: PodKind; label?: string };
export type SceneNode = { name: string; pods: ScenePod[]; tainted?: boolean; down?: boolean; note?: string };

const GRAY: Palette = { top: "var(--gray-top)", left: "var(--gray-left)", right: "var(--gray-right)", stroke: "var(--gray-stroke)" };
const PAL: Record<PodKind, Palette> = {
  ok: PALETTE.green,
  pending: PALETTE.amber,
  bad: PALETTE.red,
  new: PALETTE.sky,
  old: PALETTE.violet,
  term: GRAY,
};

const C = Math.cos(Math.PI / 6);
const SLAB_W = 150; // x
const SLAB_D = 52; // y
const GAP = 16;
const POD = 20;
const COLS = 4;

/** Worker nodes as isometric slabs; pods are boxes standing on them. */
export function ClusterScene({ nodes }: { nodes: SceneNode[] }) {
  const n = nodes.length;
  const pitch = SLAB_D + GAP;
  const Ymax = n * pitch;
  const ox = Ymax * C + 24;
  const oy = 56;
  const p = makeProj(ox, oy);
  const width = ox + SLAB_W * C + 150;
  const height = oy + (SLAB_W + Ymax) * 0.5 + 40;

  return (
    <svg viewBox={`0 0 ${width.toFixed(0)} ${height.toFixed(0)}`} className="w-full" role="img" aria-label="Cluster nodes and pods in isometric view">
      <style>{isoStyles}</style>
      {nodes.map((node, i) => {
        const y = i * pitch;
        const [lx, ly] = p(SLAB_W + 10, y + SLAB_D / 2, 0);
        return (
          <g key={node.name} opacity={node.down ? 0.45 : 1}>
            <Box p={p} x={0} y={y} w={SLAB_W} d={SLAB_D} h={5} pal={node.down ? { ...PALETTE.red, top: "var(--dead-top)", left: "var(--dead-left)", right: "var(--dead-right)", stroke: "var(--dead-stroke)" } : PALETTE.slab} />
            {node.pods.map((pod, k) => {
              const col = k % COLS;
              const row = Math.floor(k / COLS);
              return (
                <g key={pod.id} className="iso-drop">
                  <Box
                    p={p}
                    x={8 + col * (POD + 14)}
                    y={y + 6 + row * (POD + 6)}
                    z={5}
                    w={POD}
                    d={POD}
                    h={pod.kind === "term" ? 6 : 15}
                    pal={PAL[pod.kind]}
                    sw={0.9}
                  />
                </g>
              );
            })}
            {node.pods.map((pod, k) => {
              const col = k % COLS;
              const row = Math.floor(k / COLS);
              const h = pod.kind === "term" ? 6 : 15;
              const [tx, ty] = p(8 + col * (POD + 14) + POD / 2, y + 6 + row * (POD + 6) + POD / 2, 5 + h);
              return (
                <text
                  key={`l-${pod.id}`}
                  x={tx}
                  y={ty - 3}
                  fontSize={8}
                  fontWeight={700}
                  textAnchor="middle"
                  fill="var(--ink-hi)"
                  stroke="var(--background)"
                  strokeWidth={2.5}
                  paintOrder="stroke"
                  strokeLinejoin="round"
                >
                  {pod.label ?? "pod"}
                </text>
              );
            })}
            <text x={lx} y={ly + 3} fontSize={11} fill="var(--ink)" fontWeight={600}>
              {node.name}
              {node.tainted ? " ⚠ gpu taint" : ""}
              {node.down ? " ✕ down" : ""}
            </text>
            {node.note && (
              <text x={lx} y={ly + 16} fontSize={10} fill="var(--ink-mid)">
                {node.note}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export const LEGEND: { kind: PodKind; text: string }[] = [
  { kind: "ok", text: "Running / Ready" },
  { kind: "pending", text: "Pending / Starting" },
  { kind: "bad", text: "Failing" },
  { kind: "new", text: "New version" },
  { kind: "old", text: "Old version" },
  { kind: "term", text: "Terminating" },
];

export function Legend({ kinds }: { kinds?: PodKind[] }) {
  const swatch: Record<PodKind, string> = {
    ok: "#4ade80",
    pending: "#fbbf24",
    bad: "#f87171",
    new: "#38bdf8",
    old: "#a78bfa",
    term: "#94a3b8",
  };
  return (
    <div className="flex flex-wrap gap-3 text-xs text-slate-400">
      {LEGEND.filter((l) => !kinds || kinds.includes(l.kind)).map((l) => (
        <span key={l.kind} className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-sm" style={{ background: swatch[l.kind] }} />
          {l.text}
        </span>
      ))}
    </div>
  );
}
