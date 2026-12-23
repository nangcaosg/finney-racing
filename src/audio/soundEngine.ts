const tune = [
  76, 79, 81, 79, 76, 0, 74, 72, 72, 76, 79, 0, 81, 84, 79, 0, 77, 81, 84, 81,
  79, 0, 76, 72, 74, 76, 79, 74, 72, 0, 0, 0,
];
const hz = (key: number) => 440 * 2 ** ((key - 69) / 12);
export function soundEngine() {
  let ctx: AudioContext | undefined,
    master: GainNode,
    music: GainNode,
    effects: GainNode,
    noise: AudioBuffer;
  let enabled = true,
    paused = false,
    next = 0,
    index = 0,
    timer = 0;
  const ducks = new Set<string>();
  function ramp(node: GainNode, value: number, time: number) {
    if (!ctx) return;
    const now = ctx.currentTime;
    node.gain.cancelScheduledValues(now);
    node.gain.setTargetAtTime(value, now, time);
  }
  function duck(reason: "mic" | "word", on: boolean) {
    if (on) ducks.add(reason);
    else ducks.delete(reason);
    ramp(effects, ducks.size ? 0.24 : 1, 0.05);
    ramp(music, ducks.size ? 0.15 : 1, ducks.size ? 0.018 : 0.18);
  }
  function tone(
    bus: GainNode,
    f: number,
    t: number,
    length: number,
    vol: number,
    end = f,
    type: OscillatorType = "sine",
  ) {
    if (!ctx) return;
    const osc = ctx.createOscillator(),
      env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f, t);
    osc.frequency.exponentialRampToValueAtTime(end, t + length);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(vol, t + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(env).connect(bus);
    osc.onended = () => {
      osc.disconnect();
      env.disconnect();
    };
    osc.start(t);
    osc.stop(t + length);
  }
  function schedule() {
    if (!ctx || paused || !enabled) return;
    const now = ctx.currentTime;
    next = Math.max(next, now);
    while (next < now + 0.12) {
      const n = tune[index];
      if (n) {
        tone(music, hz(n), next, 0.38, 0.085);
        tone(music, hz(n) * 3, next, 0.09, 0.011);
      }
      if (index % 4 === 0)
        tone(
          music,
          hz([48, 43, 45, 40, 41, 48, 43, 48][index / 4]),
          next,
          0.7,
          0.08,
        );
      next += 30 / 115;
      index = (index + 1) % tune.length;
    }
  }
  function unlock() {
    try {
      if (!ctx) {
        ctx = new AudioContext();
        master = ctx.createGain();
        master.connect(ctx.destination);
        master.gain.value = enabled && !paused ? 0.7 : 0;
        music = ctx.createGain();
        music.connect(master);
        effects = ctx.createGain();
        effects.connect(master);
        effects.gain.value = ducks.size ? 0.24 : 1;
        music.gain.value = ducks.size ? 0.15 : 1;
        noise = ctx.createBuffer(
          1,
          Math.ceil(ctx.sampleRate * 0.38),
          ctx.sampleRate,
        );
        const samples = noise.getChannelData(0);
        for (let i = 0; i < samples.length; i++)
          samples[i] = Math.random() * 2 - 1;
        timer = window.setInterval(schedule, 50);
        schedule();
      }
      if (ctx.state !== "running") void ctx.resume().catch(() => {});
    } catch {
      /* Silent play is always available. */
    }
  }
  function whoosh() {
    if (!ctx || paused || !enabled) return;
    const t = ctx.currentTime,
      source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain();
    source.buffer = noise;
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1500, t);
    filter.frequency.exponentialRampToValueAtTime(260, t + 0.32);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.12, t + 0.07);
    gain.gain.linearRampToValueAtTime(0, t + 0.34);
    source.connect(filter).connect(gain).connect(effects);
    source.onended = () => {
      source.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
    source.start();
  }
  function effect(
    event:
      | "turn"
      | "pickup"
      | "boost"
      | "boing"
      | "win"
      | "power"
      | "pop"
      | "heart"
      | "combo"
      | "pit",
    streak = 0,
  ) {
    if (!ctx || !enabled || paused) return;
    const t = ctx.currentTime;
    if (event === "turn" || event === "boost") whoosh();
    const melodies = {
      power: [76, 81, 86],
      pop: [88, 74],
      heart: [69, 65],
      combo: [72 + streak, 76 + streak, 84 + streak],
      pit: [72, 76, 74, 79, 84],
    } as const;
    if (event in melodies) {
      const notes = melodies[event as keyof typeof melodies];
      notes.forEach((note, i) =>
        tone(effects, hz(note), t + i * 0.09, 0.22, 0.08),
      );
    }
    if (event === "pickup") {
      const f = hz(76 + Math.min(15, streak * 2));
      tone(effects, f, t, 0.24, 0.114);
      tone(effects, f * 1.5, t + 0.05, 0.19, 0.048);
    }
    if (event === "boing") {
      tone(effects, 155, t, 0.16, 0.16, 620, "triangle");
      tone(effects, 620, t + 0.12, 0.38, 0.12, 165, "triangle");
    }
    if (event === "boost" || event === "win") {
      const win = event === "win";
      (win ? [72, 76, 79, 84, 81, 84, 88] : [60, 67, 76]).forEach((n, i) =>
        tone(effects, hz(n), t + i * (win ? 0.135 : 0.033), 0.55, 0.09),
      );
    }
  }
  return {
    unlock,
    duck,
    effect,
    set(active: boolean, halt: boolean) {
      enabled = active;
      paused = halt;
      ramp(master, enabled && !paused ? 0.7 : 0, 0.005);
    },
    dispose() {
      clearInterval(timer);
      void ctx?.close();
      ctx = undefined;
    },
  };
}
