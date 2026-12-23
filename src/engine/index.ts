import { juice, type RaceStatus } from "./juice";
import type { soundEngine } from "../audio/soundEngine";
import { road } from "./road";
import type { Difficulty } from "./rules";
import * as T from "three";

export function reward(seconds: number) {
  return seconds < 1.5
    ? { speed: 2, stars: 3, label: "Super Turbo!" }
    : seconds <= 3
      ? { speed: 1.6, stars: 2, label: "Turbo!" }
      : { speed: 1.25, stars: 1, label: "GREAT!" };
}

export function createScene(
  host: HTMLElement,
  onTurbo: (speed: number) => void,
  sound: ReturnType<typeof soundEngine>,
  award: (n: number) => void,
  status: (value: RaceStatus, pit: boolean) => void,
) {
  host.innerHTML =
    '<canvas></canvas><div class="kart"><i></i><i></i><img src="/rear.png" alt="Bé Coca"><img class="buddy" src="/buddy.svg" alt="Starrie"></div>';
  const canvas = host.querySelector("canvas")!,
    kart = host.querySelector<HTMLElement>(".kart")!;
  let world: ReturnType<typeof road> | undefined;
  try {
    world = road(canvas);
  } catch {
    /* keep static road */
  }

  const fx = juice(host, kart, world, sound, award, Math.random, status);
  let x = 1,
    lane = 1,
    speed = 1,
    last = 0,
    paused = true,
    frame = 0,
    gateTime = 0;
  const shell = host.parentElement!;
  function tick(t: number) {
    const dt = Math.min(0.05, (t - last) / 1000);
    last = t;
    if (paused) return;

    x = T.MathUtils.damp(x, lane, 8, dt);
    host.dataset.lane = String(Math.round(x));
    const draw = () => {
      const portrait = host.clientHeight > host.clientWidth;
      const point = world?.project(x, 0, 0.38);
      const px = point ? 0.5 + point.x * 0.5 : 0.5 + (x - 1) * 0.29;
      const py = point
        ? Math.min(0.88, 0.5 - point.y * 0.5)
        : portrait
          ? 0.74
          : 0.8;
      kart.style.left = px * 100 + "%";
      kart.style.top = py * 100 + "%";
      kart.style.transform =
        "translate(-50%,-86%) rotate(" +
        ((lane - x) * 7 + (world?.bank ?? 0) * 13) +
        "deg)";
      fx.step(dt, x, px, py);

      const gates = shell.querySelector<HTMLElement>(".gates");
      if (gates && world) {
        if (!gates.classList.contains("passing"))
          gateTime = Math.min(6, gateTime + dt);
        const ahead = 23 - gateTime * 2.65;
        const left = world.project(0, ahead, 0.5).x;
        const center = world.project(1, ahead, 0.5);
        const spacing = (center.x - left) * 50;
        gates.style.setProperty("--gate-y", 50 - center.y * 50 + "%");
        gates.style.setProperty(
          "--gate-width",
          Math.max(
            portrait ? 14 : 8,
            Math.min(portrait ? 29 : 18, spacing * 0.94),
          ) + "%",
        );
        for (let i = 0; i < 3; i++) {
          const p = world.project(i, ahead, 0.5);
          gates.style.setProperty(
            "--gate-" + i,
            Math.max(11, Math.min(89, 50 + p.x * 50)) + "%",
          );
        }
      }
    };
    if (world) world.step(dt, speed * fx.speed, draw);
    else draw();
    const mood = world?.mood ?? 0;
    host.style.setProperty("--sunset", String(Math.min(mood * 1.5, 0.7)));
    host.style.setProperty("--twilight", String(Math.max(0, mood * 2 - 1)));
    if (!paused) frame = requestAnimationFrame(tick);
  }
  return {
    fx,
    reset(mode: Difficulty) {
      x = lane = 1;
      gateTime = 0;
      world?.reset();
      fx.reset(mode);
    },
    gate(round: number) {
      gateTime = 0;
      world?.progress(round / 7);
    },
    pause(p: boolean) {
      host.dataset.paused = String(p);
      paused = p;
      cancelAnimationFrame(frame);
      if (!p) frame = requestAnimationFrame(tick);
    },
    steer(i: number, v: number) {
      if (i !== lane && !paused) fx.turn();
      lane = i;
      host.dataset.fast = String(v >= 1.6);
      speed = v;
      host.dataset.boost = String(v > 1);
      onTurbo(v);
    },
    dispose() {
      cancelAnimationFrame(frame);
      fx.dispose();
      world?.dispose();
      host.replaceChildren();
    },
  };
}
