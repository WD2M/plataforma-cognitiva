import { useEffect, useRef, type MutableRefObject } from "react";

interface NeuralStage3DProps {
  pointerRef: MutableRefObject<{ x: number; y: number }>;
  className?: string;
  theme?: "dark" | "light";
}

interface Node3D {
  x: number;
  y: number;
  z: number;
  color: string;
  size: number;
}

const DARK_COLORS = ["#1E3A8A", "#4F46E5", "#9333EA"];
const LIGHT_COLORS = [
  "rgba(255, 255, 255, 0.94)",
  "rgba(196, 181, 253, 0.94)",
  "rgba(224, 231, 255, 0.9)",
];
const NODE_COUNT = 55;

function createNeuralNodes(theme: "dark" | "light"): {
  nodes: Node3D[];
  edges: [number, number][];
} {
  const palette = theme === "light" ? LIGHT_COLORS : DARK_COLORS;
  const nodes: Node3D[] = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < NODE_COUNT; i++) {
    const y = 1 - (i / (NODE_COUNT - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    const radialScale = 0.86 + ((i * 37) % 10) * 0.024;
    nodes.push({
      x: Math.cos(theta) * r * radialScale,
      y: y * radialScale,
      z: Math.sin(theta) * r * radialScale,
      color: palette[i % palette.length],
      size: 2.1 + (i % 3) * 0.85,
    });
  }
  const edges: [number, number][] = [];
  for (let i = 0; i < NODE_COUNT; i++) {
    for (let j = i + 1; j < NODE_COUNT; j++) {
      const dx = nodes[i].x - nodes[j].x;
      const dy = nodes[i].y - nodes[j].y;
      const dz = nodes[i].z - nodes[j].z;
      if (dx * dx + dy * dy + dz * dz < 0.42) edges.push([i, j]);
    }
  }
  return { nodes, edges };
}

export default function NeuralStage3D({
  pointerRef,
  className = "",
  theme = "dark",
}: NeuralStage3DProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { nodes, edges } = createNeuralNodes(theme);
    let width = 0;
    let height = 0;
    let rafId = 0;
    let autoY = 0;
    let rotX = 0.18;
    let rotY = 0;
    let velX = 0;
    let velY = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const render = () => {
      autoY += 0.0032;
      const targetX = 0.18 - pointerRef.current.y * 0.55;
      const targetY = autoY + pointerRef.current.x * 0.75;
      velX = velX * 0.84 + (targetX - rotX) * 0.06;
      velY = velY * 0.84 + (targetY - rotY) * 0.06;
      rotX += velX;
      rotY += velY;

      ctx.clearRect(0, 0, width, height);
      const cx = width * 0.5;
      const cy = height * 0.5;
      const radius = Math.min(width, height) * 0.39;
      const fov = 460;
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      const projected = nodes.map((n, idx) => {
        const x1 = n.x * cosY - n.z * sinY;
        const z1 = n.z * cosY + n.x * sinY;
        const y2 = n.y * cosX - z1 * sinX;
        const z2 = (z1 * cosX + n.y * sinX) * radius;
        const scale = fov / (fov + z2 + radius * 0.35);
        const depth = Math.min(1, Math.max(0.15, (radius - z2) / (2 * radius) + 0.2));
        return { sx: cx + x1 * radius * scale, sy: cy + y2 * radius * scale, z: z2, scale, depth, idx };
      });

      ctx.lineWidth = 1;
      const edgeAlphaScale = theme === "light" ? 0.45 : 0.34;
      for (const [a, b] of edges) {
        const p1 = projected[a];
        const p2 = projected[b];
        ctx.globalAlpha = Math.min(p1.depth, p2.depth) * edgeAlphaScale;
        ctx.strokeStyle = nodes[a].color;
        ctx.beginPath();
        ctx.moveTo(p1.sx, p1.sy);
        ctx.lineTo(p2.sx, p2.sy);
        ctx.stroke();
      }

      projected.sort((a, b) => b.z - a.z);
      for (const p of projected) {
        const node = nodes[p.idx];
        ctx.globalAlpha = Math.min(0.95, p.depth * 0.9);
        ctx.fillStyle = node.color;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, node.size * p.scale, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [pointerRef, theme]);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}
