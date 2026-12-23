import { Gates } from "./engine/Gates";
import { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { App } from "@capacitor/app";
import { createScene, reward } from "./engine";
import { packs } from "./data/topics";
import { save, practice } from "./db";
import { listen, match } from "./speech";
import { Mommy, Walkthrough, Parents, Exit, HUD } from "./components";
import "./style.css";
import "./race.css";
import "./round.css";
packs.forEach((p) => void save("word_packs", p));
void save("vehicles", { id: "coca", unlocked: true });
function Rain() {
  return (
    <div className="rain">
      {Array.from({ length: 32 }, (_, i) => (
        <i
          key={i}
          style={{
            left: ((i * 37) % 100) + "%",
            animationDelay: (i % 9) * 0.09 + "s",
          }}
        >
          ⭐
        </i>
      ))}
    </div>
  );
}
function Racing() {
  const [page, show] = useState("timer"),
    [modal, open] = useState(""),
    [voice, mic] = useState(false),
    [hidden, hide] = useState(document.hidden);
  const [end, deadline] = useState(0),
    [left, time] = useState(0),
    [stars, score] = useState(0),
    [round, next] = useState(0),
    [speed, turbo] = useState(1);
  const [feedback, say] = useState<{ label: string; lane: number; answered: boolean } | null>(null),
    [notice, note] = useState(""),
    [, draw3d] = useState(true);
  const host = useRef<HTMLDivElement>(null),
    scene = useRef<ReturnType<typeof createScene> | null>(null),
    locked = useRef(false),
    start = useRef(0);
  const playing = page === "race" && !modal && !hidden;

  const [topic, select] = useState(3),
    [sound, setSound] = useState(true),
    [picked, pick] = useState(-1),
    [offset, shuffle] = useState(0);
  const names = [
    "Food",
    "Fruit & veg",
    "Drinks",
    "Animals",
    "Family",
    "Colors",
    "Home",
    "Nature",
    "Body",
    "Clothes",
    "Travel",
    "Play",
    "Numbers",
    "School",
    "My day",
    "People",
    "Words",
  ];
  const pack = packs[topic];
  const deck = pack.words.map((w) => ({ ...w, packId: pack.id }));
  function begin() {
    next(0);
    score(0);
    say(null);
    pick(-1);
    shuffle(Math.floor(Math.random() * deck.length));
    scene.current?.steer(1, 1);
    show("race");
  }
  const toggle = () => (voice ? mic(false) : open("mic"));
  const player = useRef<HTMLAudioElement | null>(null);
  useEffect(() => {
    if (player.current) player.current.muted = !sound;
  }, [sound]);
  const audioButton = (
    <button aria-label="Âm thanh" onClick={() => setSound(!sound)}>
      {sound ? "🔊" : "🔇"}
    </button>
  );
  const gate = [0, 1, 2].map(
    (i) => deck[(round * 3 + i + offset) % deck.length],
  );
  useEffect(() => {
    try {
      scene.current = createScene(host.current!, turbo);
    } catch {
      draw3d(false);
      note("Chạm vào thẻ để chơi");
    }
    const visibility = () => hide(document.hidden);
    document.addEventListener("visibilitychange", visibility);
    const back = App.addListener("backButton", () =>
      open((x) => (x ? "" : "exit")),
    );
    return () => {
      scene.current?.dispose();
      document.removeEventListener("visibilitychange", visibility);
      void back.then((h) => h.remove());
    };
  }, []);
  useEffect(() => {
    if (!end) return;
    function tick() {
      const t = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      time(t);
      if (!t) {
        show("rest");
        open("");
        mic(false);
        deadline(0);
      }
    }
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [end]);

  useEffect(() => {
    scene.current?.pause(!playing);
  }, [playing]);
  useEffect(() => {
    if (!playing || feedback) return;
    locked.current = false;
    start.current = performance.now();
    scene.current?.steer(Number(host.current?.dataset.lane ?? 1), 1);
    function choose(i: number | null) {
      if (locked.current || Date.now() >= end) return;
      locked.current = true;
      pick(i ?? -1);
      const lane = i ?? 1,
        w = gate[lane];
      const r =
        i === null
          ? { speed: 0.8, stars: 0, label: "Cùng đọc nhé" }
          : reward((performance.now() - start.current) / 1000);
      scene.current?.steer(lane, r.speed);
      score((s) => s + r.stars);
      say({ label: r.label, lane, answered: i !== null });
      void practice(w.id, w.packId, i !== null);
      void save("race_sessions", {
        id: String(end),
        createdAt: Date.now(),
        packId: w.packId,
        stars: stars + r.stars,
        controlMode: voice ? "voice" : "tap",
        rounds: round + 1,
      });
    }
    tap.current = choose;
    const timer = setTimeout(() => choose(null), 6000);
    const stop = voice
      ? listen(
          (s, final) => {
            const lane = match(s, gate);
            if (lane !== null || final) choose(lane);
          },
          () => {
            if (!locked.current) {
              mic(false);
              note("Mic chưa sẵn sàng • Chạm thẻ nhé!");
            }
          },
        )
      : undefined;
    return () => {
      clearTimeout(timer);
      stop?.();
      tap.current = () => {};
    };
  }, [round, playing, voice, feedback]);
  const tap = useRef<(i: number) => void>(() => {});
  useEffect(() => {
    if (!feedback || !playing) return;
    const audio = new Audio(gate[feedback.lane].audio);
    player.current = audio;
    if (!feedback.answered) audio.playbackRate = 0.78;
    if (sound) void audio.play().catch(() => note("Chưa phát được âm thanh"));
    const timer = setTimeout(
      () => {
        say(null);
        pick(-1);
        if (round === 7) show("done");
        else next((n) => n + 1);
      },
      speed === 2 ? 1800 : 2100,
    );
    return () => {
      audio.pause();
      clearTimeout(timer);
    };
  }, [feedback, playing]);
  const close = () => open("");
  return (
    <main data-page={page}>
      <div ref={host} id="track" />
      {page === "home" && (
        <div inert={!!modal}>
          <div className="logo">
            {["FINNEY", "RACING"].map((row) => (
              <div key={row}>
                {[...row].map((c, i) => (
                  <span key={i}>{c}</span>
                ))}
              </div>
            ))}
          </div>
          <nav>
            {audioButton}
            <button onClick={toggle}>{voice ? "🎙 MIC" : "☝ TAP"}</button>
            <button onClick={() => open("parents")}>🔒 Parents</button>
          </nav>
          <img className="hero" src="/car.png" />
          <img className="friend" src="/buddy.svg" />
          <div className="topics">
            <h1>SELECT A TOPIC</h1>
            <div
              className="rail"
              ref={(el) => {
                if (el && !el.dataset.ready) {
                  el.dataset.ready = "1";
                  el.scrollLeft = ((topic - 1) * el.clientWidth) / 3;
                }
              }}
            >
              {packs.map((p, i) => (
                <button
                  key={i}
                  aria-pressed={i === topic}
                  onClick={(e) => {
                    select(i);
                    e.currentTarget.scrollIntoView({
                      behavior: "smooth",
                      inline: "center",
                      block: "nearest",
                    });
                  }}
                >
                  <img src={p.words[0].img} />
                  {names[i]}
                </button>
              ))}
            </div>
            <button className="play" onClick={begin}>
              ▶ PLAY!
            </button>
          </div>
        </div>
      )}
      {page === "race" && (
        <section inert={!!modal}>
          <header>
            <button className={picked >= 0 ? "ok" : ""} onClick={toggle}>
              {picked >= 0
                ? gate[picked].en.toUpperCase() + " ✓"
                : voice
                  ? "🎙 ▂▄▆█▆▄▂ → TAP"
                  : "☝ TAP → MIC"}
            </button>
            <div className="progress">
              <div style={{ backgroundSize: (round + 1) * 12.5 + "% 100%" }} />
              {round + 1}/8 🏁　⭐ {stars}
            </div>
            <div>
              <button onClick={() => open("pause")}>Ⅱ</button>
              {audioButton}
            </div>
          </header>
          <Gates
            playing={playing}
            feedback={!!feedback}
            round={round}
            gate={gate}
            choose={(i) => tap.current(i)}
            highlighted={feedback?.lane ?? -1}
          />
          <div className="zones">
            {gate.map((w, i) => (
              <button
                key={w.id}
                disabled={!!feedback}
                onClick={() => tap.current(i)}
              >
                {w.en}
              </button>
            ))}
          </div>
          {feedback ? (
            <output className="word-feedback">
              <span>{feedback.label}</span>
              <strong lang="en">{gate[feedback.lane].en}</strong>
            </output>
          ) : notice && <output>{notice}</output>}
          {speed === 2 && feedback && <Rain />}
        </section>
      )}
      {page === "done" && <Rain />}
      {(modal || !["race", "home"].includes(page)) && (
        <aside>
          <article role="dialog" aria-modal="true">
            {modal === "pause" ? (
              <>
                <h1>Tạm dừng</h1>
                <p>
                  {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
                </p>
                <button onClick={close}>Tiếp tục</button>
                <button
                  onClick={() => {
                    say(null);
                    show("home");
                    close();
                  }}
                >
                  TOPICS
                </button>
              </>
            ) : page === "done" && !modal ? (
              <>
                <h1>Round Complete!</h1>
                <p>🏆 {stars} ⭐</p>
                <button className="play" onClick={begin}>
                  PLAY AGAIN
                </button>
                <button onClick={() => show("home")}>TOPICS</button>
              </>
            ) : modal === "parents" ? (
              <Parents close={close} />
            ) : modal === "exit" ? (
              <Exit
                close={close}
                exit={() => {
                  deadline(0);
                  show("timer");
                  mic(false);
                  say(null);
                  close();
                  void App.exitApp().catch(() => {});
                }}
              />
            ) : modal === "mic" ? (
              <>
                <h1>Ba mẹ cho phép dùng mic?</h1>
                <p>
                  Mic chỉ nghe từ tiếng Anh để lái xe ngay trên thiết bị. Không
                  ghi âm, lưu hay gửi giọng nói. Nếu máy thiếu nhận diện ngoại
                  tuyến, bé có thể chạm thẻ.
                </p>
                <button
                  onClick={() => {
                    note("");
                    mic(true);
                    close();
                  }}
                >
                  Bật mic
                </button>
                <button onClick={close}>Dùng chạm</button>
              </>
            ) : page === "timer" ? (
              <>
                <Mommy
                  start={(n) => {
                    deadline(Date.now() + n * 60000);
                    score(0);
                    next(0);
                    say(null);
                    note("");
                    show("intro");
                    void save("settings", { id: "local", minutes: n });
                  }}
                />
                <div>
                  <button className="secondary" onClick={() => open("parents")}>
                    Dành cho ba mẹ
                  </button>
                </div>
              </>
            ) : page === "intro" ? (
              <Walkthrough play={() => show("home")} />
            ) : (
              <>
                <h1>Đến giờ nghỉ mắt!</h1>
                <p>Con đã nhặt được {stars} sao. Cùng nhìn ra xa nhé!</p>
                <button onClick={() => show("timer")}>Về nhà</button>
              </>
            )}
          </article>
        </aside>
      )}
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<Racing />);
if (
  (import.meta.env.PROD &&
    location.protocol === "https:" &&
    location.hostname !== "localhost") ||
  (import.meta.env.PROD &&
    location.protocol === "http:" &&
    location.hostname === "localhost")
)
  navigator.serviceWorker?.register("/sw.js");
