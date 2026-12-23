import { layout, type Item } from "./collectibles";
import type { soundEngine } from "../audio/soundEngine";
import type { road } from "./road";
export function juice(
  host: HTMLElement,
  kart: HTMLElement,
  world: ReturnType<typeof road> | undefined,
  sound: ReturnType<typeof soundEngine>,
  award: (n: number) => void,
  random = Math.random,
) {
  const buddy = kart.querySelector<HTMLElement>(".buddy")!;
  function node(name: string, label = "") {
    const el = document.createElement("div");
    el.className = name;
    el.textContent = label;
    host.append(el);
    return el;
  }
  node("speedlines");
  const cloud = node("puffCloud", "☁"),
    gift = node("rainbowGift", "🎁");
  const fallback = world
    ? []
    : Array.from({ length: 6 }, () => node("gold", "⭐"));
  const pool = Array.from({ length: 48 }, () => ({
    el: node("fx"),
    life: 0,
    duration: 0,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    type: "",
  }));
  let cursor = 0,
    elapsed = 0,
    clock = 0,
    slow = 0,
    streak = 0,
    items: Item[] = [],
    finish: (() => void) | undefined;
  let aspect = 1,
    wide = true;
  const resize = new ResizeObserver(() => {
    if (host.clientHeight) {
      aspect = host.clientWidth / host.clientHeight;
      wide = aspect > 1;
    }
  });
  resize.observe(host);
  const screen = (lane: number) => 0.5 + (lane - 1) * (wide ? 0.3 : 0.29);
  function emit(type: string, x: number, y: number, n: number, label = "") {
    for (let i = 0; i < n; i++) {
      const p = pool[cursor++ % pool.length],
        a = Math.random() * 6.28;
      p.type = type;
      p.x = x;
      p.y = y;
      p.duration = p.life =
        type === "popup" ? 0.76 : 0.42 + Math.random() * 0.41;
      p.vx = type === "popup" ? 0 : Math.cos(a) * 0.23;
      p.vy = type === "popup" ? -0.19 : Math.sin(a) * 0.23 - 0.12;
      p.el.className = "fx " + type;
      p.el.textContent = label;
      p.el.hidden = type === "spark" && !!world;
      if (type === "spark" && !world) p.el.textContent = "⭐";
    }
  }
  function position(el: HTMLElement, x: number, y: number, size: number) {
    el.hidden = false;
    el.style.left = x * 100 + "%";
    el.style.top = y * 100 + "%";
    el.style.transform = "translate(-50%,-50%) scale(" + size + ")";
  }
  function clear() {
    items = [];
    finish = undefined;
    slow = 0;
    streak = 0;
    cloud.hidden = gift.hidden = true;
    fallback.forEach((el) => (el.hidden = true));
  }
  clear();
  return {
    clear,
    dispose() {
      resize.disconnect();
    },
    start(round: number, lane: number, end: () => void) {
      clear();
      elapsed = 0;
      items = layout(round, lane, random);
      finish = end;
    },
    turn(x: number) {
      sound.effect("turn");
      for (const side of [-1, 1])
        emit(
          "dust",
          screen(x) + (side * 0.076) / aspect,
          wide ? 0.86 : 0.79,
          5,
        );
    },
    match(lane: number, speed: number) {
      if (speed >= 1.6) sound.effect("boost");
      emit("spark", 0.5 + (lane - 1) * 0.18, 0.45, 21);
    },
    step(dt: number, car: number) {
      clock += dt;
      slow = Math.max(0, slow - dt);
      const factor = slow > 0 ? 0.75 : 1;
      elapsed += dt * factor;
      const cx = screen(car),
        cy = wide ? 0.71 : 0.72;
      for (let i = 0; i < items.length; i++) {
        const item = items[i],
          remaining = item.at - elapsed;
        if (item.used || remaining > 1.35) continue;
        const star = item.kind === "star",
          obstacle = item.kind === "cloud";
        const el = star ? fallback[i] : obstacle ? cloud : gift;
        const close = Math.abs(car - item.lane) < (obstacle ? 0.39 : 0.54);
        const magnet =
          !obstacle && close
            ? Math.max(0, Math.min(1, 1 - remaining / 0.32))
            : 0;
        const depth = ((1.35 - remaining) / 1.35) ** 2;
        const x =
          0.5 + (screen(item.lane + item.offset) - 0.5) * (0.25 + 0.75 * depth);
        const y = 0.37 + depth * (cy - 0.37);
        if (remaining <= 0 && (close || remaining < -0.32)) {
          item.used = true;
          if (el) el.hidden = true;
          if (!close) {
            streak = 0;
            continue;
          }
          if (obstacle) {
            slow = 0.6;
            streak = 0;
            sound.effect("boing");
            emit("bubble", cx, cy, 16);
            kart.animate(
              [
                { translate: "0 0", rotate: "0deg" },
                { translate: "0 -3vh", rotate: "-5deg" },
                { translate: "0 0", rotate: "4deg" },
                { rotate: "0deg" },
              ],
              520,
            );
          } else {
            const value = star ? 1 : 5;
            award(value);
            sound.effect("pickup", streak++);
            emit("popup", cx, 0.62, 1, "+" + value + " ⭐");
            if (!star) {
              buddy.animate([{ rotate: "0deg" }, { rotate: "360deg" }], 650);
              emit("spark", cx, cy, 24);
            }
          }
          continue;
        }
        const px = x + (cx - x) * magnet,
          py = y + (cy - y) * magnet;
        if (el) position(el, px, py, 0.36 + depth * 0.85);
        else
          world?.stars.put(
            px * aspect,
            py,
            0.017 + 0.029 * depth,
            clock * 5 + i,
          );
      }
      for (const p of pool) {
        if (p.life <= 0) continue;
        p.life -= dt;
        if (p.life <= 0) {
          p.el.hidden = true;
          continue;
        }
        const life = p.life / p.duration;
        p.x += (p.vx * dt) / aspect;
        p.y += p.vy * dt;
        if (p.type === "spark" && world) {
          p.vy += 0.57 * dt;
          world.stars.put(
            p.x * aspect,
            p.y,
            0.022 * life,
            clock * 7 + p.vx * 25,
          );
        } else {
          position(p.el, p.x, p.y, p.type === "popup" ? 1 : 1.4 - life * 0.85);
          p.el.style.opacity = String(Math.min(1, life * 2));
        }
      }
      if (finish && elapsed > 3.23) {
        const done = finish;
        clear();
        done();
      }
      return factor;
    },
  };
}
