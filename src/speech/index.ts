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
  onerror: (event: { error: string }) => void;
  onend: () => void;
}
const localEnglish = { langs: ["en-US"], processLocally: true };
type Availability =
  "available" | "downloadable" | "downloading" | "unavailable";
type Constructor = {
  new (): Recognition;
  available?(options: typeof localEnglish): Promise<Availability>;
  install?(options: typeof localEnglish): Promise<boolean>;
};

function localRecognizer() {
  const env = window as Window & {
    SpeechRecognition?: Constructor;
    webkitSpeechRecognition?: Constructor;
  };
  for (const C of [env.SpeechRecognition, env.webkitSpeechRecognition]) {
    if (!C) continue;
    try {
      const instance = new C();
      if ("processLocally" in instance) return { C, instance };
    } catch {
      // Some embedded browsers expose the API without implementing it.
    }
  }
}

export async function prepareMic(): Promise<string | null> {
  const recognizer = localRecognizer();
  if (!recognizer)
    return "Trình duyệt này chưa hỗ trợ nhận giọng nói trên máy. Hãy mở game bằng Chrome bản mới hoặc dùng Chạm.";
  try {
    const { C } = recognizer;
    if (!C.available) return null;
    const status = await C.available(localEnglish);
    if (status === "available") return null;
    if (status === "downloading")
      return "Chrome đang tải gói tiếng Anh. Đợi tải xong rồi bấm Bật mic lại nhé.";
    if (status === "downloadable" && (await C.install?.(localEnglish)))
      return null;
    if (status === "unavailable")
      return "Thiết bị này chưa hỗ trợ gói tiếng Anh ngoại tuyến. Bé có thể dùng Chạm.";
    return "Chưa tải được gói tiếng Anh. Hãy kết nối mạng rồi bấm Bật mic lại.";
  } catch {
    return "Trình duyệt chặn tải gói tiếng Anh. Hãy mở link trực tiếp trong Chrome rồi thử lại.";
  }
}

export function listen(
  result: (s: string, final: boolean) => void,
  fallback: (message: string) => void,
  listening: (active: boolean) => void = () => {},
) {
  const recognizer = localRecognizer();
  let active = true,
    r: Recognition | undefined;
  const fail = (message: string) => {
    if (active) {
      active = false;
      listening(false);
      fallback(message);
    }
  };
  try {
    if (!recognizer) throw Error();
    r = recognizer.instance;
    if (!("processLocally" in r)) throw Error();
    r.processLocally = true;
    if (!r.processLocally) throw Error();
    r.lang = "en-US";
    r.interimResults = true;
    r.onresult = (e) => {
      const a = e.results[0];
      if (active && a?.[0]) result(a[0].transcript, a.isFinal);
    };
    r.onend = () => {
      if (active) listening(false);
    };
    r.onerror = ({ error }) => {
      if (error === "no-speech" || error === "aborted") return;
      const message =
        error === "not-allowed" || error === "service-not-allowed"
          ? "Mic bị chặn. Hãy cho phép Finney Racing dùng mic trong cài đặt trang."
          : error === "language-not-supported"
            ? "Gói tiếng Anh chưa sẵn sàng. Hãy bấm Bật mic để thử tải lại."
            : error === "audio-capture"
              ? "Không tìm thấy mic đang hoạt động. Hãy kiểm tra mic của thiết bị."
              : "Chưa khởi động được mic. Bé có thể chạm thẻ để chơi.";
      fail(message);
    };
    r.onstart = () => {
      if (active) listening(true);
    };
    r.start();
  } catch {
    fail("Trình duyệt chưa khởi động được nhận giọng nói trên máy.");
  }
  return () => {
    active = false;
    listening(false);
    r?.abort();
  };
}
