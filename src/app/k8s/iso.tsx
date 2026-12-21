"use client";



/**
 * Isometric SVG primitives. Same idea as a classic isometric engine:
 * project(x, y, z) -> [ox + (x - y) * cos30, oy + (x + y) * 0.5 - z]
 * Larger x + y means nearer to the viewer, so draw in ascending (x + y) order.
 */
const C = Math.cos(Math.PI / 6);

export type Proj = (x: number, y: number, z?: number) => [number, number];
export const makeProj =
  (ox: number, oy: number): Proj =>
  (x, y, z = 0) => [ox + (x - y) * C, oy + (x + y) * 0.5 - z];

export type Palette = { top: string; left: string; right: string; stroke: string };

export const PALETTE = {
  slab: { top: "var(--slab-top)", left: "var(--slab-left)", right: "var(--slab-right)", stroke: "var(--slab-stroke)" },
  sky: { top: "#bae6fd", left: "#7dd3fc", right: "#38bdf8", stroke: "#0c4a6e" },
  amber: { top: "#fde68a", left: "#fbbf24", right: "#d97706", stroke: "#78350f" },
  red: { top: "#fecaca", left: "#f87171", right: "#dc2626", stroke: "#7f1d1d" },
  green: { top: "#bbf7d0", left: "#4ade80", right: "#16a34a", stroke: "#14532d" },
  violet: { top: "#ddd6fe", left: "#a78bfa", right: "#7c3aed", stroke: "#3b0764" },
} satisfies Record<string, Palette>;

const pts = (a: [number, number][]) => a.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** A box with its back-left-bottom corner at (x, y, z); w along x, d along y, h up. */
export function Box({
  p, x, y, z = 0, w, d, h, pal, sw = 1.2,
}: {
  p: Proj; x: number; y: number; z?: number; w: number; d: number; h: number; pal: Palette; sw?: number;
}) {
  const common = { stroke: pal.stroke, strokeWidth: sw, strokeLinejoin: "round" as const };
  return (
    <g>
      {/* left face: the y + d side, visible from the front-left */}
      <polygon points={pts([p(x, y + d, z), p(x + w, y + d, z), p(x + w, y + d, z + h), p(x, y + d, z + h)])} fill={pal.left} {...common} />
      {/* right face: the x + w side */}
      <polygon points={pts([p(x + w, y + d, z), p(x + w, y, z), p(x + w, y, z + h), p(x + w, y + d, z + h)])} fill={pal.right} {...common} />
      {/* top */}
      <polygon points={pts([p(x, y, z + h), p(x + w, y, z + h), p(x + w, y + d, z + h), p(x, y + d, z + h)])} fill={pal.top} {...common} />
    </g>
  );
}

export const isoStyles = `
@keyframes iso-drop { from { transform: translateY(-14px); opacity: 0 } to { transform: translateY(0); opacity: 1 } }
@keyframes iso-flow {
  0% { transform: translate(0,0); opacity: 0 }
  12% { opacity: 1 }
  88% { opacity: 1 }
  100% { transform: translate(var(--dx), var(--dy)); opacity: 0 }
}
.iso-drop { animation: iso-drop .25s ease-out both }
.iso-flow { animation: iso-flow var(--dur, 1.8s) linear infinite }
.iso-flow-paused { animation-play-state: paused }
`;


