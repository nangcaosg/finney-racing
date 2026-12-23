import { layout, type Item } from "./collectibles";
import { runRules, type Difficulty, type Power } from "./rules";
import type { soundEngine } from "../audio/soundEngine";
import type { road } from "./road";

const icons = {
  barrier: "🧸",
  jelly: "🫧",
  cloud: "☁️",
  gift: "🎁",
  magnet: "🧲",
  shield: "🛡️",
  rocket: "🚀",
  heart: "🥛",
} as const;

export type RaceStatus = ReturnType<ReturnType<typeof runRules>["status"]>;

export function juice(
  host: HTMLElement,
  kart: HTMLElement,
  world: ReturnType<typeof road> | undefined,
  sound: ReturnType<typeof soundEngine>,
  award: (n: number) => void,
  random = Math.random,
  publish: (status: RaceStatus, pit: boolean) => void = () => {},
) {
  const rules = runRules();
  function node(name: string, label = "") {
    const el = document.createElement("div");
    el.className = name;
    el.textContent = label;
    el.hidden = true;
    host.append(el);
    return el;
  }
  const speedlines = node("speedlines");
  speedlines.hidden = false;
  const itemsUI = Array.from({ length: 8 }, () => node("track-item"));
  const chevron = node("curve-warning");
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
    pickupStreak = 0,
    trail = 0;
  let items: Item[] = [];
  let finish: (() => void) | undefined;
  let status = rules.status();
  let aspect = 1,
    wide = true,
    carX = 0.5,
    carY = 0.73;
  let direction = "";
  const resize = new ResizeObserver(() => {
    if (host.clientHeight) {
      aspect = host.clientWidth / host.clientHeight;
      wide = aspect > 1;
    }
  });
  resize.observe(host);

  function report(pit = false) {
    const next = rules.status();
    if (
      pit ||
      next.energy !== status.energy ||
      next.streak !== status.streak ||
      next.best !== status.best ||
      next.shield !== status.shield ||
      next.magnet !== status.magnet ||
      next.rocket !== status.rocket
    ) {
      status = next;
      publish(status, pit);
    }
  }
  function emit(type: string, x: number, y: number, n: number, label = "") {
    for (let i = 0; i < n; i++) {
      const p = pool[cursor++ % pool.length],
        a = Math.random() * 6.28;
      p.type = type;
      p.x = x;
      p.y = y;
      p.duration = p.life =
        type === "popup" ? 0.8 : 0.38 + Math.random() * 0.32;
      p.vx = type === "popup" ? 0 : Math.cos(a) * 0.23;
      p.vy = type === "popup" ? -0.19 : Math.sin(a) * 0.23 - 0.12;
      p.el.className = "fx " + type;
      p.el.textContent = label || (type === "spark" && !world ? "★" : "");
      p.el.hidden = type === "spark" && !!world;
    }
  }
  function position(el: HTMLElement, x: number, y: number, size: number) {
    el.hidden = false;
    el.style.left = x * 100 + "%";
    el.style.top = y * 100 + "%";
    el.style.transform = "translate(-50%,-50%) scale(" + size + ")";
  }
  function clearSegment() {
    items = [];
    finish = undefined;
    pickupStreak = 0;
    itemsUI.forEach((el) => (el.hidden = true));
  }
  function impact(jelly: boolean, legacyCloud = false) {
    const result = rules.hit();
    if (result === "ignored") return result;
    emit(jelly ? "splash" : "bubble", carX, carY, 16);
    if (result === "shield") sound.effect("pop");
    else {
      sound.effect("boing");
      slow = jelly ? 1.5 : legacyCloud ? 0.6 : 0.85;
      if (result === "heart") sound.effect("heart");
    }
    report(result === "pit");
    return result;
  }

  return {
    reset(mode: Difficulty) {
      clearSegment();
      rules.reset(mode);
      slow = elapsed = clock = trail = 0;
      pool.forEach((p) => {
        p.life = 0;
        p.el.hidden = true;
      });
      report();
    },
    clear: clearSegment,
    dispose() {
      resize.disconnect();
    },
    start(round: number, lane: number, end: () => void) {
      clearSegment();
      elapsed = 0;
      items = layout(round, lane, random);
      for (let i = 0; i < items.length; i++) {
        const { kind } = items[i],
          el = itemsUI[i];
        el.className = "track-item " + kind;
        el.textContent = kind === "star" ? "★" : icons[kind];
      }
      finish = end;
    },
    hitFork() {
      return impact(false);
    },
    answer(clean: boolean) {
      const multiplier = rules.answer(clean);
      if (multiplier > 1 && clean) {
        emit("popup", carX, carY - 0.2, 1, "COMBO ×" + multiplier + "!");
        sound.effect("combo", multiplier);
      }
      report();
      return multiplier;
    },
    turn() {
      sound.effect("turn");
      emit("dust", carX, carY, 6);
    },
    match(lane: number, speed: number) {
      if (speed >= 1.6) sound.effect("boost");
      emit("spark", 0.5 + (lane - 1) * 0.16, 0.45, 14);
    },
    get speed() {
      return (slow > 0 && !rules.rocket ? 0.75 : 1) * (rules.rocket ? 1.75 : 1);
    },
    step(dt: number, car: number, x = 0.5, y = 0.73) {
      carX = x;
      carY = y;
      rules.step(dt);
      clock += dt;
      const factor = this.speed;
      slow = Math.max(0, slow - dt);
      elapsed += dt;
      if (host.dataset) {
        host.dataset.power = rules.rocket
          ? "rocket"
          : rules.magnet
            ? "magnet"
            : "";
        host.dataset.shield = String(rules.status().shield);
        host.dataset.blink = String(rules.blinking);
      }
      const bank = world?.bank ?? 0;
      if (rules.rocket || Math.abs(bank) > 0.29) {
        trail -= dt;
        if (trail <= 0) {
          trail = 0.095;
          for (const side of [-1, 1])
            emit(
              rules.rocket ? "spark" : "drift",
              carX + (side * 0.038) / aspect,
              carY + 0.07,
              1,
            );
        }
      }
      const warning = world?.warning ?? 0;
      if (world && Math.abs(warning) > 0.23) {
        const sign = warning > 0 ? "› ›" : "‹ ‹";
        if (direction !== sign) chevron.textContent = direction = sign;
        const point = world.project(warning > 0 ? -0.95 : 2.95, 18, 1.4);
        position(chevron, 0.5 + point.x * 0.5, 0.5 - point.y * 0.5, 0.9);
      } else chevron.hidden = true;
      for (let i = 0; i < items.length; i++) {
        const item = items[i],
          remaining = item.at - elapsed;
        if (item.used || remaining > 1.45) continue;
        const { kind } = item;
        const star = kind === "star";
        const obstacle =
          kind === "cloud" || kind === "jelly" || kind === "barrier";
        const movement =
          item.kind === "barrier"
            ? (0.5 + 0.5 * Math.sin(elapsed * 4)) * (item.lane === 2 ? -1 : 1)
            : item.kind === "cloud"
              ? Math.sin(elapsed * 3) * 0.19
              : 0;
        const lane = item.lane + movement;
        const close =
          Math.abs(car - lane) < (obstacle ? 0.42 : 0.55) ||
          (star && rules.magnet);
        const el = itemsUI[i];
        const depth = Math.max(0, Math.min(1, 1 - remaining / 1.45));
        const ahead = Math.max(0, remaining * 17);
        if (obstacle && remaining > 0)
          world?.obstacle(kind, lane, ahead, clock);
        const point = world?.project(
          lane + item.offset,
          ahead,
          obstacle ? 0.94 : 0.45,
        );
        const px = point
          ? 0.5 + point.x * 0.5
          : 0.5 + (lane - 1) * 0.29 * (0.35 + 0.65 * depth);
        const py = point
          ? 0.5 - point.y * 0.5
          : 0.37 + depth * ((wide ? 0.71 : 0.72) - 0.37);
        if (remaining <= 0) {
          item.used = true;
          el.hidden = true;
          if (!close) continue;
          if (obstacle) {
            pickupStreak = 0;
            impact(item.kind === "jelly", item.kind === "cloud");
            if (rules.ended) {
              clearSegment();
              break;
            }
          } else if (item.kind === "star" || item.kind === "gift") {
            const value = star ? 1 : 5;
            award(value);
            sound.effect("pickup", pickupStreak++);
            emit("popup", carX, carY - 0.09, 1, "+" + value + " ★");
          } else {
            rules.collect(item.kind as Power);
            sound.effect("power");
            emit("spark", carX, carY, 13);
          }
          continue;
        }
        const pull = star && rules.magnet ? Math.min(1, depth ** 3) : 0;
        const sx = px + (carX - px) * pull,
          sy = py + (carY - py) * pull;
        if (world && obstacle) el.classList.add("world-obstacle");
        if (star && world)
          world.stars.put(
            sx * aspect,
            sy,
            0.014 + 0.024 * depth,
            clock * 5 + i,
          );
        else position(el, sx, sy, 0.38 + depth * 0.77);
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
        if (p.type === "spark" && world)
          world.stars.put(p.x * aspect, p.y, 0.022 * life, clock * 7);
        else {
          position(p.el, p.x, p.y, p.type === "popup" ? 1 : 1.35 - life * 0.55);
          p.el.style.opacity = String(Math.min(1, life * 2));
        }
      }
      if (finish && elapsed > 3.23) {
        const done = finish;
        clearSegment();
        done();
      }
      report();
      return factor;
    },
  };
}
