import { useState } from "react";
export function Mommy({ start }: { start: (n: number) => void }) {
  return (
    <>
      <img src="/finney/mommy_portrait.webp" />
      <h1>Finney Racing</h1>
      <p>Mẹ Cáo nhờ ba mẹ chọn giờ nghỉ mắt cho bé nhé!</p>
      {[10, 15, 30].map((n) => (
        <button key={n} onClick={() => start(n)}>
          {n} phút
        </button>
      ))}
    </>
  );
}
export function Walkthrough({ play }: { play: () => void }) {
  return (
    <>
      <img src="/finney/coca_portrait.webp" />
      <h1>Cùng Bé Coca đua xe!</h1>
      <p>
        Chạm vào một thẻ để chọn làn. Hoặc nhờ ba mẹ bật mic rồi đọc từ tiếng
        Anh trên thẻ.
      </p>
      <button onClick={play}>Bắt đầu</button>
      <button onClick={play}>Bỏ qua</button>
    </>
  );
}
export function Parents({ close }: { close: () => void }) {
  const [[a, b]] = useState(() => [
    13 + Math.floor(Math.random() * 30),
    8 + Math.floor(Math.random() * 12),
  ]);
  const [ok, set] = useState(false);
  return (
    <>
      {ok ? (
        <>
          <h1>Dành cho ba mẹ</h1>
          <p>CocaLingo đồng hành cùng ba mẹ dạy bé song ngữ.</p>
          <a href="mailto:nangcaosg@gmail.com">Góp ý qua email</a>
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            set(Number(new FormData(e.currentTarget).get("answer")) === a + b);
          }}
        >
          <label>
            Ba mẹ ơi, {a} + {b} ={" "}
            <input
              required
              autoComplete="off"
              name="answer"
              inputMode="numeric"
              className="w-16 border rounded"
            />
          </label>
          <button>Mở</button>
        </form>
      )}
      <button onClick={close}>Quay lại</button>
    </>
  );
}
export function Exit({ close, exit }: { close: () => void; exit: () => void }) {
  return (
    <>
      <h1>Con muốn dừng chơi?</h1>
      <button onClick={close}>Tiếp tục</button>
      <button onClick={exit}>Thoát</button>
    </>
  );
}
export function HUD({
  stars,
  left,
  voice,
  toggle,
  home,
}: {
  stars: number;
  left: number;
  voice: boolean;
  toggle: () => void;
  home: () => void;
}) {
  return (
    <header className="hud">
      <button className="pill icon" onClick={home} aria-label="Tạm dừng">
        Ⅱ
      </button>
      <b key={stars} className="pill stars">
        ⭐ {stars}
      </b>
      <b className="pill clock">
        ⏱ {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
      </b>
      <button
        className={"pill mic" + (voice ? " on" : "")}
        onClick={toggle}
        aria-pressed={voice}
      >
        <span className="wave" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
        {voice ? "Mic" : "Chạm"}
      </button>
    </header>
  );
}
