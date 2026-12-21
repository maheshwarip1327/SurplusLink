import React, { useEffect, useRef } from 'react';

export function HeroNetworkCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let mouse = { x: 0.5, y: 0.5 };

    const nodes = [
      { x: 0.14, y: 0.24, vx: 0.00025, vy: 0.00018, r: 4.5, color: '#1e885f' },
      { x: 0.36, y: 0.16, vx: -0.0002, vy: 0.00022, r: 3.5, color: '#e09626' },
      { x: 0.58, y: 0.28, vx: 0.00018, vy: -0.0002, r: 5, color: '#136345' },
      { x: 0.82, y: 0.2, vx: -0.00024, vy: 0.00016, r: 4, color: '#d46b27' },
      { x: 0.24, y: 0.68, vx: 0.00022, vy: -0.00015, r: 4, color: '#e09626' },
      { x: 0.48, y: 0.78, vx: -0.00018, vy: -0.00022, r: 4.5, color: '#1e885f' },
      { x: 0.76, y: 0.74, vx: 0.00015, vy: 0.0002, r: 3.8, color: '#d46b27' },
      { x: 0.9, y: 0.52, vx: -0.00022, vy: -0.00018, r: 4.2, color: '#136345' },
    ];

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = parent.clientWidth * dpr;
      canvas.height = parent.clientHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const onMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = (e.clientX - rect.left) / Math.max(1, rect.width);
      mouse.y = (e.clientY - rect.top) / Math.max(1, rect.height);
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    let t = 0;
    const draw = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);
      t += 0.008;

      if (!reduced) {
        nodes.forEach((n) => {
          n.x += n.vx;
          n.y += n.vy;
          if (n.x < 0.06 || n.x > 0.94) n.vx *= -1;
          if (n.y < 0.08 || n.y > 0.9) n.vy *= -1;
        });
      }

      // Draw curved organic connections
      for (let i = 0; i < nodes.length; i += 1) {
        for (let j = i + 1; j < nodes.length; j += 1) {
          const a = nodes[i];
          const b = nodes[j];
          const dx = (a.x - b.x) * w;
          const dy = (a.y - b.y) * h;
          const dist = Math.hypot(dx, dy);
          if (dist < 380) {
            const alpha = (1 - dist / 380) * 0.17;
            ctx.strokeStyle = i % 2 === 0 ? `rgba(19, 99, 69, ${alpha})` : `rgba(212, 107, 39, ${alpha})`;
            ctx.lineWidth = 1.15;
            ctx.beginPath();
            const mx = (a.x + b.x) * 0.5 * w + (mouse.x - 0.5) * 24;
            const my = (a.y + b.y) * 0.5 * h - 18 + (mouse.y - 0.5) * 18;
            ctx.moveTo(a.x * w, a.y * h);
            ctx.quadraticCurveTo(mx, my, b.x * w, b.y * h);
            ctx.stroke();

            // Traveling glowing parcel dot along primary arcs
            if (!reduced && (i + j) % 3 === 0) {
              const p = (t * 0.65 + (i * 0.23)) % 1;
              const px = (1 - p) * (1 - p) * (a.x * w) + 2 * (1 - p) * p * mx + p * p * (b.x * w);
              const py = (1 - p) * (1 - p) * (a.y * h) + 2 * (1 - p) * p * my + p * p * (b.y * h);
              ctx.fillStyle = 'rgba(224, 150, 38, 0.72)';
              ctx.beginPath();
              ctx.arc(px, py, 2.3, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }

      // Draw nodes with soft halo
      nodes.forEach((n) => {
        const nx = n.x * w;
        const ny = n.y * h;
        ctx.fillStyle = n.color;
        ctx.globalAlpha = 0.18;
        ctx.beginPath();
        ctx.arc(nx, ny, n.r * 2.7, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = 0.75;
        ctx.beginPath();
        ctx.arc(nx, ny, n.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      });

      if (!reduced) {
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  return <canvas ref={canvasRef} className="hero-network-canvas" aria-hidden="true" />;
}
