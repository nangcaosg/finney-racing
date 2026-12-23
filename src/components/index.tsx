export function Mommy({
  start,
  minutes,
}: {
  minutes: number;
  start: (n: number) => void;
}) {
  return (
    <>
      <img src="/finney/mommy_portrait.webp" />
      <h1>Finney Racing</h1>
      <p>Mẹ Cáo nhờ ba mẹ chọn giờ nghỉ mắt cho bé nhé!</p>
      {[10, 15, 30].map((n) => (
        <button aria-pressed={minutes === n} key={n} onClick={() => start(n)}>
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
    <header className="flex items-center justify-between px-3">
      <button onClick={home}>Ⅱ</button>
      <b>⭐ {stars}</b>
      <b>
        {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
      </b>
      <button onClick={toggle}>{voice ? "🎙 Mic" : "☝ Chạm"}</button>
    </header>
  );
}
