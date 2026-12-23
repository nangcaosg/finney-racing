import { FamilyPanels } from "./FamilyPanels";
import type { AgeLevel } from "../data/topics";
import type { Difficulty } from "../engine/rules";
import { useEffect, useState } from "react";
import { weeklyCount } from "../db";
type Props = {
  close: () => void;
  age: AgeLevel | null;
  chooseAge: (level: AgeLevel) => void;
  voice: boolean;
  mode: (v: boolean) => Promise<boolean>;
  micMessage: string;
  micBusy: boolean;
  minutes: number;
  choose: (n: number) => void;
  difficulty: Difficulty;
  setDifficulty: (mode: Difficulty) => void;
};
export function Parents(p: Props) {
  const [[a, b]] = useState(() => [
    7 + Math.floor(Math.random() * 7),
    4 + Math.floor(Math.random() * 6),
  ]);
  const [answer, set] = useState(""),
    [error, wrong] = useState(false),
    [ok, unlock] = useState(false);
  if (ok) return <Hub {...p} />;
  function key(k: string) {
    if (k === "✓") {
      if (Number(answer) === a + b) unlock(true);
      else {
        wrong(true);
        set("");
      }
      return;
    }
    wrong(false);
    set(k === "⌫" ? answer.slice(0, -1) : (answer + k).slice(0, 2));
  }
  return (
    <div className="lockbox">
      <div>
        <img src="/finney/mommy_portrait.webp" />
        <h1>Dành cho ba mẹ</h1>
        <p>Ba mẹ giải phép tính để mở cài đặt nhé.</p>
        <button onClick={p.close}>Quay lại</button>
      </div>
      <div>
        <div className="sum">
          {a} + {b} = {answer || "?"}
        </div>
        <div className="keypad">
          {[..."123456789⌫0✓"].map((k) => (
            <button key={k} onClick={() => key(k)}>
              {k}
            </button>
          ))}
        </div>
        <small role="status">
          {error ? "Chưa đúng, thử lại nhé!" : "Nhấn ✓ để xác nhận"}
        </small>
      </div>
    </div>
  );
}
function Hub({
  close,
  age,
  chooseAge,
  voice,
  micMessage,
  micBusy,
  mode,
  minutes,
  choose,
  difficulty,
  setDifficulty,
}: Props) {
  const [count, set] = useState<number | null>(null),
    [info, toggle] = useState(false),
    [consent, explain] = useState(false);
  useEffect(() => {
    void weeklyCount().then(set);
  }, []);
  return (
    <div className="hub">
      <div className="hubtop">
        <h1>Góc phụ huynh</h1>
        <button onClick={close}>Đóng ×</button>
      </div>
      <div className="hubgrid">
        <div>
          <h2>Giờ nghỉ mắt</h2>
          <p>Áp dụng từ đầu phiên chơi.</p>
          {[10, 15, 30].map((n) => (
            <button
              aria-pressed={minutes === n}
              key={n}
              onClick={() => choose(n)}
            >
              {n} phút
            </button>
          ))}
          <h2>Điều khiển</h2>
          <button
            aria-pressed={!voice}
            onClick={() => {
              mode(false);
              explain(false);
            }}
          >
            ☝ Chạm
          </button>
          <button aria-pressed={voice} onClick={() => explain(true)}>
            🎙 Giọng nói
          </button>
          {consent && (
            <div>
              <p>
                Mic chỉ nhận từ tiếng Anh trên máy. Game không lưu hay gửi giọng
                nói. Nếu thiếu nhận diện ngoại tuyến, bé dùng chạm.
              </p>
              <button
                disabled={micBusy}
                onClick={async () => {
                  if (await mode(true)) explain(false);
                }}
              >
                {micBusy ? "Đang chuẩn bị tiếng Anh…" : "Bật mic"}
              </button>
              {micMessage && <p role="status">{micMessage}</p>}
            </div>
          )}
        </div>
        <div>
          <h2>Game mode</h2>
          <button
            aria-pressed={difficulty === "explore"}
            onClick={() => setDifficulty("explore")}
          >
            Explore Mode
          </button>
          <button
            aria-pressed={difficulty === "challenge"}
            onClick={() => setDifficulty("challenge")}
          >
            Challenge Mode
          </button>
          <p>
            {difficulty === "explore"
              ? "Ages 2–4 · Gentle bumps, no early end."
              : "Ages 5–8 · Three hearts and word forks."}
          </p>
          <div className="weekly">
            <b>{count ?? "–"}</b> Weekly Words
            <p>Từ khác nhau đã luyện trong 7 ngày qua</p>
          </div>
          <FamilyPanels age={age} chooseAge={chooseAge} />
          <div className="promo">
            <img src="/finney/mommy_portrait.webp" />
            <h2>CocaLingo</h2>
            <small>Bilingual Parenting Companion</small>
            <br />
            <button onClick={() => toggle(!info)}>
              {info ? "Thu gọn" : "Khám phá"}
            </button>
            {info && (
              <p>
                Trợ lý song ngữ cho ba mẹ. Sau khi đua, hãy cùng bé tìm một đồ
                vật vừa học và gọi tên bằng cả tiếng Việt và tiếng Anh.
              </p>
            )}
          </div>
          <a href="mailto:nangcaosg@gmail.com">Góp ý qua email</a>
        </div>
      </div>
    </div>
  );
}
