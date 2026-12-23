import { road } from "./road";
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

  let x = 1,
    lane = 1,
    speed = 1,
    phase = 0,
    last = 0,
    paused = true,
    frame = 0;
  function tick(t: number) {
    const dt = Math.min(0.05, (t - last) / 1000);
    last = t;
    if (paused) return;
    phase += dt * speed * 0.32;
    x = T.MathUtils.damp(x, lane, 8, dt);
    host.dataset.lane = String(Math.round(x));
    kart.style.left =
      50 + (x - 1) * (host.clientWidth > host.clientHeight ? 30 : 29) + "%";
    kart.style.transform = "translateX(-50%) rotate(" + (lane - x) * 7 + "deg)";
    world?.step(dt, speed);
    frame = requestAnimationFrame(tick);
  }
  return {
    pause(p: boolean) {
      paused = p;
      cancelAnimationFrame(frame);
      if (!p) frame = requestAnimationFrame(tick);
    },
    steer(i: number, v: number) {
      lane = i;
      speed = v;
      host.dataset.boost = String(v > 1);
      onTurbo(v);
    },
    dispose() {
      cancelAnimationFrame(frame);
      world?.dispose();
      host.replaceChildren();
    },
  };
}
