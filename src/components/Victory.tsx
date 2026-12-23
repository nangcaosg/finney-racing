import { useEffect, useRef } from "react";
import { WebGLRenderer } from "three";
import { starPool } from "../engine/collectibles";
export function Victory() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    const pool = starPool();
    const resize = new ResizeObserver(() =>
      renderer.setSize(canvas.clientWidth, canvas.clientHeight, false),
    );
    resize.observe(canvas);
    renderer.setAnimationLoop((ms) => {
      const t = ms * 0.001;
      renderer.clear();
      for (let i = 0; i < 46; i++) {
        const x = ((i * 0.618) % 1) + 0.025 * Math.sin(i + t);
        pool.put(
          (x * canvas.width) / canvas.height,
          ((t * (0.15 + (i % 5) * 0.04) + i * 0.37) % 1) * 1.1 - 0.05,
          0.009 + (i % 4) * 0.004,
          t * 3 + i,
        );
      }
      pool.draw(renderer);
    });
    return () => {
      resize.disconnect();
      renderer.setAnimationLoop(null);
      pool.dispose();
      renderer.dispose();
    };
  }, []);
  return (
    <div className="finishScene" aria-hidden="true">
      <div className="arch">
        <b>FINISH</b>
        <i />
        <i />
      </div>
      <img className="champ" src="/win.png" />
      <img className="winnerStar" src="/buddy.svg" />
      <canvas ref={ref} />
    </div>
  );
}
