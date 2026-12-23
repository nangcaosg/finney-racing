export type Difficulty = "explore" | "challenge";
export type Power = "magnet" | "shield" | "rocket" | "heart";
export type Hit = "ignored" | "gentle" | "shield" | "heart" | "pit";

export const fullEnergy = 3;
export const laneWidth = 3.2;
export const comboMultiplier = (streak: number) =>
  Math.max(1, Math.min(4, streak));

export function forkFor(round: number, challenge: boolean) {
  if (!challenge || round % 2 === 0) return null;
  const target = Math.floor(round / 2) % 3;
  return { target, hazard: (target + 1) % 3 };
}

export function curveOffsetX(distance: number, ahead: number) {
  const wave = (s: number) => 8 * Math.sin(s / 25) + 4 * Math.sin(s / 11);
  return wave(distance + ahead) - wave(distance);
}

export function runRules() {
  let mode: Difficulty = "explore";
  let energy = fullEnergy,
    streak = 0,
    best = 0;
  let clock = 0,
    grace = 0,
    magnet = 0,
    rocket = 0,
    shield = false;
  return {
    reset(difficulty: Difficulty) {
      mode = difficulty;
      energy = fullEnergy;
      streak = best = clock = grace = magnet = rocket = 0;
      shield = false;
    },
    step(dt: number) {
      clock += dt;
    },
    get magnet() {
      return clock < magnet;
    },
    get rocket() {
      return clock < rocket;
    },
    get blinking() {
      return clock < grace && Math.floor(clock * 7) % 2 === 0;
    },
    get ended() {
      return energy === 0;
    },
    status() {
      return {
        energy,
        best,
        streak,
        shield,
        magnet: Math.max(0, Math.ceil(magnet - clock)),
        rocket: Math.max(0, Math.ceil(rocket - clock)),
      };
    },
    collect(power: Power) {
      if (power === "magnet") magnet = clock + 6;
      if (power === "rocket") rocket = clock + 3;
      if (power === "shield") shield = true;
      if (power === "heart" && mode === "challenge")
        energy = Math.min(fullEnergy, energy + 1);
    },
    answer(clean: boolean) {
      streak = clean ? streak + 1 : 0;
      best = Math.max(best, streak);
      return mode === "challenge" ? comboMultiplier(streak) : 1;
    },
    hit(): Hit {
      if (clock < rocket || clock < grace || energy === 0) return "ignored";
      if (shield) {
        shield = false;
        return "shield";
      }
      if (mode === "explore") return "gentle";
      streak = 0;
      grace = clock + 1.25;
      energy--;
      return energy === 0 ? "pit" : "heart";
    },
  };
}
