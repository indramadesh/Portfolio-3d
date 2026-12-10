// Dot-matrix cursor trail: dots swell where the pointer has just been, then fade.
import { useEffect, useRef } from "react";

export default function CursorTrail({ color = "#ffffff", blend = "normal", zIndex = 45 }) {
  const ref = useRef(null);
  useEffect(() => {
    if (matchMedia("(pointer: coarse)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cv = ref.current, ctx = cv.getContext("2d"), C = 7, R = 6;
    let cols, rows, g, dpr, lx = null, ly = 0, active = false, raf = 0;
    const size = () => {
      dpr = Math.min(devicePixelRatio, 2);
      cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
      cols = Math.ceil(innerWidth / C); rows = Math.ceil(innerHeight / C);
      g = new Float32Array(cols * rows);
    };
    const stamp = (x, y, pow) => {
      const cx = (x / C) | 0, cy = (y / C) | 0;
      for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
        const X = cx + i, Y = cy + j;
        if (X < 0 || Y < 0 || X >= cols || Y >= rows) continue;
        const d = Math.hypot(i, j) / R;
        if (d > 1) continue;
        const k = Y * cols + X;
        g[k] = Math.min(1, g[k] + (1 - d) * (1 - d) * pow);
      }
    };
    let last = 0;
    const draw = (now) => {
      const decay = Math.pow(0.95, Math.min(6, (now - last) / 16.7 || 1)); // frame-rate independent fade
      last = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      ctx.fillStyle = color;
      let any = false;
      ctx.beginPath();
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const k = y * cols + x, v = g[k];
        if (v < 0.02) { g[k] = 0; continue; }
        any = true;
        const r = v * C * 0.5, px = x * C + C / 2, py = y * C + C / 2;
        ctx.moveTo(px + r, py); ctx.arc(px, py, r, 0, 6.2832);
        g[k] = v * decay;
      }
      ctx.fill();
      if (any) raf = requestAnimationFrame(draw); else active = false;
    };
    const move = (e) => {
      const x = e.clientX, y = e.clientY;
      if (lx !== null) {
        const dist = Math.hypot(x - lx, y - ly), n = Math.max(1, (dist / (C * 1.5)) | 0);
        for (let s = 1; s <= n; s++) stamp(lx + ((x - lx) * s) / n, ly + ((y - ly) * s) / n, Math.min(0.7, 0.18 + dist / 220));
      }
      lx = x; ly = y;
      if (!active) { active = true; last = performance.now(); raf = requestAnimationFrame(draw); }
    };
    size();
    addEventListener("resize", size);
    addEventListener("pointermove", move, { passive: true });
    return () => { removeEventListener("resize", size); removeEventListener("pointermove", move); cancelAnimationFrame(raf); };
  }, [color]);
  return <canvas ref={ref} aria-hidden="true" style={{ position: "fixed", inset: 0, width: "100vw", height: "100vh", pointerEvents: "none", zIndex, mixBlendMode: blend }} />;
}
