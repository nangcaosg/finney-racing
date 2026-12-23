import { soundEngine } from "./audio/soundEngine";
import "./juice.css";
import { Gates } from "./engine/Gates";
import { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { App } from "@capacitor/app";
import { createScene, reward } from "./engine";
import { forkFor, fullEnergy, type Difficulty } from "./engine/rules";
import type { RaceStatus } from "./engine/juice";
import "./challenge.css";
import { ageBands, packs, topicsForAge, type AgeLevel } from "./data/topics";
import { save, practice, savedDifficulty, savedAge } from "./db";
import { listen, match, prepareMic } from "./speech";
import { Mommy, Walkthrough, Exit } from "./components";
import "./style.css";
import "./race.css";
import "./round.css";
packs.forEach((p) => void save("word_packs", p));
void save("vehicles", { id: "coca", unlocked: true });
import { Parents } from "./components/Parents";
import { Victory } from "./components/Victory";
import "./finish.css";
function Racing() {
  const [minutes, setMinutes] = useState(15);
  const [age, setAge] = useState<AgeLevel | null>(null);
  const ageChosen = useRef(false);
  useEffect(() => {
    void savedAge().then((level) => {
      if (!ageChosen.current) setAge(level);
    });
  }, []);
  function chooseAge(level: AgeLevel) {
    ageChosen.current = true;
    setAge(level);
    void save("settings", { id: "age", level });
  }
  const sessionStart = useRef(0);
  function chooseMinutes(n: number) {
    setMinutes(n);
    if (sessionStart.current && end) deadline(sessionStart.current + n * 60000);
    void save("settings", { id: "local", minutes: n });
  }
  const [music] = useState(soundEngine);
  const [between, segment] = useState(false);
  const [difficulty, setDifficulty] = useState<Difficulty>("explore");
  const difficultyChanged = useRef(false);
  useEffect(() => {
    let mounted = true;
    void savedDifficulty().then((mode) => {
      if (mounted && !difficultyChanged.current) setDifficulty(mode);
    });
    return () => {
      mounted = false;
    };
  }, []);
  function chooseDifficulty(mode: Difficulty) {
    difficultyChanged.current = true;
    setDifficulty(mode);
    void save("settings", { id: "difficulty", mode });
  }
  const [raceStatus, setRaceStatus] = useState<RaceStatus>({
    energy: fullEnergy,
    best: 0,
    streak: 0,
    shield: false,
    magnet: 0,
    rocket: 0,
  });
  const runId = useRef("");
  const earned = useRef(0);
  const [page, show] = useState("timer"),
    [modal, open] = useState(""),
    [voice, mic] = useState(false),
    [hidden, hide] = useState(document.hidden);
  const [end, deadline] = useState(0),
    [left, time] = useState(0),
    [stars, score] = useState(0),
    [round, next] = useState(0),
    [speed, turbo] = useState(1);
  const [feedback, say] = useState<{
      label: string;
      lane: number;
      answered: boolean;
    } | null>(null),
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
  const availableTopics = topicsForAge(age ?? 1);
  const pack =
    availableTopics.find((item) => item.index === topic) ?? availableTopics[0];
  const deck = pack.words.map((w) => ({ ...w, packId: pack.id }));
  const fork = forkFor(round, difficulty === "challenge");
  function begin() {
    scene.current?.reset(difficulty);
    runId.current = String(performance.timeOrigin + performance.now());
    note("");
    segment(false);
    earned.current = 0;
    next(0);
    score(0);
    say(null);
    pick(-1);
    shuffle(Math.floor(Math.random() * deck.length));
    scene.current?.steer(1, 1);
    show("race");
  }
  const [micMessage, micNote] = useState("");
  const [micBusy, setMicBusy] = useState(false);
  const micRequest = useRef(0);
  async function setVoice(on: boolean) {
    const request = ++micRequest.current;
    micNote("");
    if (!on) {
      setMicBusy(false);
      mic(false);
      return true;
    }
    setMicBusy(true);
    const message = await prepareMic();
    if (request !== micRequest.current || Date.now() >= (end || Infinity))
      return false;
    setMicBusy(false);
    if (message) {
      micNote(message);
      return false;
    }
    note("");
    mic(true);
    return true;
  }
  function toggle() {
    if (voice) void setVoice(false);
    else {
      micNote("");
      open("mic");
    }
  }
  const player = useRef<HTMLAudioElement | null>(null);
  useEffect(() => {
    if (player.current) player.current.muted = !sound;
  }, [sound]);
  useEffect(() => {
    music.set(sound, hidden || !!modal || page === "rest" || page === "timer");
  }, [sound, hidden, modal, page]);
  useEffect(() => {
    if (page === "done") music.effect("win");
    if (page === "pit") music.effect("pit");
  }, [page]);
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
      scene.current = createScene(
        host.current!,
        turbo,
        music,
        (n) => {
          earned.current += n;
          score(earned.current);
        },
        (value, pit) => {
          setRaceStatus(value);
          if (pit) {
            say(null);
            segment(false);
            show("pit");
          }
        },
      );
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
      music.dispose();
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
        void setVoice(false);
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
    if (page === "race" && !between) scene.current?.gate(round);
  }, [round, page, between]);
  useEffect(() => {
    if (!playing || feedback || between) return;
    locked.current = false;
    start.current = performance.now();
    scene.current?.steer(Number(host.current?.dataset.lane ?? 1), 1);
    function choose(i: number | null) {
      if (locked.current || Date.now() >= end) return;
      locked.current = true;
      const correct = i !== null && (!fork || i === fork.target);
      const lane = i ?? fork?.target ?? 1;
      const wordLane = fork?.target ?? lane;
      const w = gate[wordLane];
      const hit = fork?.hazard === i ? scene.current?.fx.hitFork() : undefined;
      const multiplier = scene.current?.fx.answer(correct) ?? 1;
      if (hit === "pit") {
        void practice(w.id, w.packId, false);
        return;
      }
      pick(correct ? lane : -1);
      const r = correct
        ? reward((performance.now() - start.current) / 1000)
        : {
            speed: hit === "ignored" || hit === "shield" ? 1 : 0.8,
            stars: 0,
            label: "Cùng đọc nhé",
          };
      scene.current?.steer(lane, r.speed);
      if (correct) scene.current?.fx.match(lane, r.speed);
      earned.current += r.stars * multiplier;
      score(earned.current);
      say({ label: r.label, lane: wordLane, answered: correct });
      void practice(w.id, w.packId, correct);
      void save("race_sessions", {
        id: runId.current,
        createdAt: Date.now(),
        packId: w.packId,
        stars: earned.current,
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
          (message) => {
            if (!locked.current) {
              void setVoice(false);
              note(message);
            }
          },
          (active) => music.duck("mic", active),
        )
      : undefined;
    return () => {
      clearTimeout(timer);
      stop?.();
      tap.current = () => {};
    };
  }, [round, playing, voice, feedback, between]);
  const tap = useRef<(i: number) => void>(() => {});
  useEffect(() => {
    if (!feedback || !playing) return;
    const audio = new Audio(gate[feedback.lane].audio);
    player.current = audio;
    audio.onplay = () => music.duck("word", true);
    audio.onended =
      audio.onpause =
      audio.onerror =
        () => music.duck("word", false);
    if (!feedback.answered) audio.playbackRate = 0.78;
    if (sound) void audio.play().catch(() => note("Chưa phát được âm thanh"));
    const timer = setTimeout(
      () => {
        say(null);
        pick(-1);
        if (round === 7) show("done");
        else if (scene.current) {
          const lane = Number(host.current?.dataset.lane ?? feedback.lane);
          segment(true);
          scene.current.steer(lane, 1);
          scene.current.fx.start(round, lane, () => {
            void save("race_sessions", {
              id: runId.current,
              createdAt: Date.now(),
              packId: pack.id,
              stars: earned.current,
              controlMode: voice ? "voice" : "tap",
              rounds: round + 1,
            });
            segment(false);
            next(round + 1);
          });
        } else next(round + 1);
      },
      speed === 2 ? 1800 : 2100,
    );
    return () => {
      audio.onplay = audio.onended = audio.onpause = audio.onerror = null;
      audio.pause();
      music.duck("word", false);
      player.current = null;
      clearTimeout(timer);
    };
  }, [feedback, playing]);
  useEffect(() => {
    if (page !== "pit") return;
    void save("race_sessions", {
      id: runId.current,
      createdAt: Date.now(),
      packId: pack.id,
      stars: earned.current,
      controlMode: voice ? "voice" : "tap",
      rounds: round + 1,
      result: "pit",
      bestStreak: raceStatus.best,
    });
  }, [page]);
  const close = () => {
    micRequest.current++;
    setMicBusy(false);
    micNote("");
    open("");
  };
  return (
    <main
      data-page={page}
      onPointerDownCapture={music.unlock}
      onKeyDownCapture={music.unlock}
      onClickCapture={music.unlock}
    >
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
          <img className="hero" src="/wave.png" />
          <img className="friend" src="/buddy.svg" />
          <div className="topics">
            <h1>SELECT A TOPIC</h1>
            <button className="difficulty" onClick={() => open("parents")}>
              {difficulty === "explore" ? "Explore Mode" : "Challenge Mode"}
            </button>
            <div
              className="rail"
              ref={(el) => {
                if (el && !el.dataset.ready) {
                  el.dataset.ready = "1";
                  el.scrollLeft =
                    (Math.max(0, availableTopics.indexOf(pack) - 1) *
                      el.clientWidth) /
                    3;
                }
              }}
            >
              {availableTopics.map((p) => (
                <button
                  key={p.id}
                  aria-pressed={p.id === pack.id}
                  onClick={(e) => {
                    select(p.index);
                    e.currentTarget.scrollIntoView({
                      behavior: "smooth",
                      inline: "center",
                      block: "nearest",
                    });
                  }}
                >
                  <img src={p.words[0].img} />
                  {p.name}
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
          <div className="race-status">
            {difficulty === "challenge" && (
              <span
                className="energy"
                role="status"
                aria-label={"Energy " + raceStatus.energy + " of 3"}
              >
                <span aria-hidden="true">
                  {"♥".repeat(raceStatus.energy) +
                    "♡".repeat(fullEnergy - raceStatus.energy)}
                </span>
              </span>
            )}
            {raceStatus.magnet > 0 && (
              <span>🧲 Magnet {raceStatus.magnet}s</span>
            )}
            {raceStatus.shield && <span>🛡️ Shield</span>}
            {raceStatus.rocket > 0 && (
              <span>🚀 Rocket {raceStatus.rocket}s</span>
            )}
            {fork && !between && !feedback && (
              <span>
                Say or tap: <strong>{gate[fork.target].en}</strong>
              </span>
            )}
          </div>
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
          {!between && (
            <Gates
              playing={playing}
              feedback={!!feedback}
              round={round}
              gate={gate}
              choose={(i) => tap.current(i)}
              highlighted={feedback?.lane ?? -1}
              fork={fork}
            />
          )}
          <div className={between ? "zones free" : "zones"}>
            {gate.map((w, i) => (
              <button
                key={w.id}
                data-hazard={(!between && fork?.hazard === i) || undefined}
                data-target={(!between && fork?.target === i) || undefined}
                disabled={!!feedback}
                onClick={() =>
                  between ? scene.current?.steer(i, 1) : tap.current(i)
                }
              >
                {between ? ["←", "↑", "→"][i] : w.en}
              </button>
            ))}
          </div>
          {feedback ? (
            <output className="word-feedback">
              <span>{feedback.label}</span>
              <strong lang="en">{gate[feedback.lane].en}</strong>
            </output>
          ) : (
            notice && <output>{notice}</output>
          )}
        </section>
      )}
      {page === "done" && <Victory />}
      {(modal || !["race", "home"].includes(page)) && (
        <aside>
          <article
            className={
              modal === "parents"
                ? "adult"
                : !modal && page === "done"
                  ? "trophy"
                  : ""
            }
            role="dialog"
            aria-modal="true"
          >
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
            ) : page === "pit" && !modal ? (
              <>
                <h1>Pit Stop</h1>
                <p>Nice try, racer!</p>
                <p>
                  {stars} stars · Best streak {raceStatus.best}
                </p>
                <button className="play" onClick={begin}>
                  TRY AGAIN
                </button>
                <button onClick={() => show("home")}>TOPICS</button>
              </>
            ) : page === "done" && !modal ? (
              <>
                <small>Round Complete!</small>
                <h1>GREAT JOB!</h1>
                <div className="trio" aria-hidden="true">
                  <b>★</b>
                  <b>★</b>
                  <b>★</b>
                </div>
                <p>+{stars} ⭐</p>
                <button className="play" onClick={begin}>
                  PLAY AGAIN
                </button>
                <button onClick={() => show("home")}>TOPICS</button>
              </>
            ) : modal === "parents" ? (
              <Parents
                close={close}
                voice={voice}
                mode={setVoice}
                micMessage={micMessage}
                micBusy={micBusy}
                minutes={minutes}
                choose={chooseMinutes}
                difficulty={difficulty}
                setDifficulty={chooseDifficulty}
                age={age}
                chooseAge={chooseAge}
              />
            ) : modal === "exit" ? (
              <Exit
                close={close}
                exit={() => {
                  deadline(0);
                  show("timer");
                  void setVoice(false);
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
                  disabled={micBusy}
                  onClick={async () => {
                    if (await setVoice(true)) close();
                  }}
                >
                  {micBusy ? "Đang chuẩn bị tiếng Anh…" : "Bật mic"}
                </button>
                <button onClick={close}>Dùng chạm</button>
                {micMessage && <p role="status">{micMessage}</p>}
              </>
            ) : page === "timer" ? (
              <>
                <Mommy
                  minutes={minutes}
                  start={(n) => {
                    sessionStart.current = Date.now();
                    setMinutes(n);
                    deadline(sessionStart.current + n * 60000);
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
                  <a
                    className="privacy-link"
                    href="/privacy.html"
                    target="_blank"
                    rel="noopener"
                  >
                    Chính sách quyền riêng tư
                  </a>
                </div>
              </>
            ) : page === "intro" ? (
              <Walkthrough play={() => show(age ? "home" : "age")} />
            ) : page === "age" ? (
              <>
                <img src="/finney/mommy_portrait.webp" alt="" />
                <h1>Chọn độ tuổi của bé</h1>
                <p>
                  Ba mẹ chọn để game hiện từ vựng phù hợp. Có thể đổi trong Góc
                  phụ huynh.
                </p>
                {ageBands.map(({ level, label }) => (
                  <button
                    key={level}
                    onClick={() => {
                      chooseAge(level);
                      show("home");
                    }}
                  >
                    {label}
                  </button>
                ))}
              </>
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
