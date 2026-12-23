function clean(s: string) {
  return s.toLowerCase().replace(/[^a-z]/g, "");
}
function near(a: string, b: string) {
  if (a.length > b.length) return near(b, a);
  if (b.length - a.length > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + Number(a.length === b.length)) === b.slice(i + 1);
}
export function match(
  text: string,
  gate: { en: string; aliases: string[] }[],
): number | null {
  const s = clean(text);
  if (!s) return null;
  const lanes = gate.map((w) => [w.en, ...w.aliases].map(clean));
  for (const test of [(x: string) => x === s, (x: string) => near(s, x)]) {
    const hits = lanes.flatMap((xs, i) => (xs.some(test) ? [i] : []));
    if (hits.length) return hits.length === 1 ? hits[0] : null;
  }
  return null;
}
interface Recognition {
  processLocally: boolean;
  lang: string;
  interimResults: boolean;
  start(): void;
  abort(): void;
  onresult: (e: {
    results: ArrayLike<
      ArrayLike<{ transcript: string }> & { isFinal: boolean }
    >;
  }) => void;
  onstart: () => void;
  onerror: () => void;
  onend: () => void;
}
type Constructor = new () => Recognition;
export function listen(
  result: (s: string, final: boolean) => void,
  fallback: () => void,
  listening: (active: boolean) => void = () => {},
) {
  const env = window as Window & {
    SpeechRecognition?: Constructor;
    webkitSpeechRecognition?: Constructor;
  };
  const C = env.SpeechRecognition ?? env.webkitSpeechRecognition;
  let active = true,
    r: Recognition | undefined;
  const fail = () => {
    if (active) {
      active = false;
      listening(false);
      fallback();
    }
  };
  try {
    if (!C) throw Error();
    r = new C();
    if (!("processLocally" in r)) throw Error();
    r.processLocally = true;
    if (!r.processLocally) throw Error();
    r.lang = "en-US";
    r.interimResults = true;
    r.onresult = (e) => {
      const a = e.results[0];
      if (active && a?.[0]) result(a[0].transcript, a.isFinal);
    };
    r.onerror = r.onend = fail;
    r.onstart = () => {
      if (active) listening(true);
    };
    r.start();
  } catch {
    fail();
  }
  return () => {
    active = false;
    listening(false);
    r?.abort();
  };
}
